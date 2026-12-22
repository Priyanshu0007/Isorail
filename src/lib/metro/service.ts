// What the REST API serves: journeys and line status. DMRC's live API is tried
// first; when Cloudflare blocks it, journeys fall back to the bundled network.
import "server-only";

import { createDmrcClient, DmrcError, type DmrcRouteMode } from "./dmrc/client";
import { formatStationName, LINE_ID_BY_DMRC_CODE } from "./dmrc/names";
import type { DmrcRoute } from "./dmrc/schemas";
import { estimateFare } from "./fare";
import { getNetwork } from "./network";
import { findRoute } from "./routing";
import type { Journey, JourneyLeg, NetworkMap, NetworkStatus, RouteMode } from "./types";

const dmrc = createDmrcClient();

/** After DMRC fails, skip it for this long so every request isn't a 4 s timeout. */
const BACKOFF_MS = 2 * 60_000;
const JOURNEY_TTL_MS = 10 * 60_000;
const STATUS_TTL_MS = 60_000;

let dmrcBlockedUntil = 0;

/** Calls DMRC unless it failed recently; returns null instead of throwing. */
async function tryDmrc<T>(call: () => Promise<T>): Promise<T | null> {
  if (Date.now() < dmrcBlockedUntil) return null;
  try {
    return await call();
  } catch (err) {
    if (err instanceof DmrcError) {
      dmrcBlockedUntil = Date.now() + BACKOFF_MS;
      console.warn(`[dmrc] ${err.message}; using bundled data for ${BACKOFF_MS / 1000}s`);
      return null;
    }
    throw err;
  }
}

function ttlCache<T>(ttlMs: number) {
  const entries = new Map<string, { expiresAt: number; value: T }>();
  return {
    get(key: string): T | undefined {
      const hit = entries.get(key);
      return hit && hit.expiresAt > Date.now() ? hit.value : undefined;
    },
    set(key: string, value: T) {
      entries.set(key, { expiresAt: Date.now() + ttlMs, value });
      if (entries.size > 500) entries.delete(entries.keys().next().value!);
    },
  };
}

const journeyCache = ttlCache<Journey>(JOURNEY_TTL_MS);
const statusCache = ttlCache<NetworkStatus>(STATUS_TTL_MS);

const DMRC_MODES: Record<RouteMode, DmrcRouteMode> = {
  fastest: "least-distance",
  "least-interchanges": "minimum-interchange",
};

/** "0:15:55" → 955 */
function parseDuration(text: string): number {
  const parts = text.split(":").map(Number);
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  return parts.reduce((total, n) => total * 60 + n, 0);
}

/** Stops ridden. DMRC's own total also counts the starting station, so both sources use this. */
const countStops = (legs: { stationIds: string[] }[]) =>
  legs.reduce((n, l) => n + l.stationIds.length - 1, 0);

/** Converts DMRC's planner answer to our ids, or null if it names stations we don't know. */
function fromDmrcRoute(
  map: NetworkMap,
  route: DmrcRoute,
  base: Pick<Journey, "fromStationId" | "toStationId" | "mode">,
): Journey | null {
  const idByCode = new Map(map.stations.filter((s) => s.code).map((s) => [s.code!, s.id]));
  const idByName = new Map(map.stations.map((s) => [s.name.toLowerCase(), s.id]));

  const legs: JourneyLeg[] = [];
  for (const leg of route.route) {
    // Prefer the station codes in `map-path` ("CWBR-NDI"); fall back to names.
    const codes = (leg["map-path"] ?? []).flatMap((pair, i) => {
      const [a, b] = pair.split("-");
      return i === 0 ? [a, b] : [b];
    });
    let ids = codes.map((code) => (code ? idByCode.get(code) : undefined));
    if (ids.length < 2 || ids.some((id) => id === undefined)) {
      ids = leg.path.map((p) => idByName.get(formatStationName(p.name).toLowerCase()));
    }
    if (ids.length < 2 || ids.some((id) => id === undefined)) return null;
    const stationIds = ids as string[];

    const line = map.lines.find((l) => stationIds.every((id) => l.stationIds.includes(id)));
    if (!line) return null;

    legs.push({
      lineId: line.id,
      stationIds,
      durationS: parseDuration(leg.path_time),
      towards: leg.towards_station ? formatStationName(leg.towards_station) : null,
      platform: leg.platform_name ?? null,
    });
  }

  return {
    ...base,
    source: "dmrc",
    fare: { amount: route.fare, currency: "INR", estimated: false },
    durationS: parseDuration(route.total_time),
    distanceM: null,
    stationCount: countStops(legs),
    interchanges: Math.max(0, legs.length - 1),
    legs,
    plannedAt: new Date().toISOString(),
  };
}

function estimateJourney(
  map: NetworkMap,
  base: Pick<Journey, "fromStationId" | "toStationId" | "mode">,
): Journey {
  const route = findRoute(map, base.fromStationId, base.toStationId, base.mode);
  const now = new Date();
  const usesAirportExpress = route.legs.some((l) => l.lineId === "airport-express");
  return {
    ...base,
    source: "estimate",
    fare: usesAirportExpress
      ? null
      : { amount: estimateFare(route.distanceM, now), currency: "INR", estimated: true },
    durationS: route.durationS,
    distanceM: route.distanceM,
    stationCount: countStops(route.legs),
    interchanges: route.interchanges,
    legs: route.legs.map((l) => ({
      lineId: l.lineId,
      stationIds: l.stationIds,
      durationS: l.durationS,
      towards: l.towards,
      platform: null,
    })),
    plannedAt: now.toISOString(),
  };
}

/**
 * Plans a journey between two station ids. Throws `RouteError` for unknown
 * stations or an unreachable destination.
 */
export async function planJourney(
  fromStationId: string,
  toStationId: string,
  mode: RouteMode,
  { live = true }: { live?: boolean } = {},
): Promise<Journey> {
  const map = getNetwork();
  const base = { fromStationId, toStationId, mode };
  // Validates the stations and gives the fallback in one step.
  const estimate = estimateJourney(map, base);
  if (!live || fromStationId === toStationId) return estimate;

  const key = `${fromStationId}:${toStationId}:${mode}`;
  const cached = journeyCache.get(key);
  if (cached) return cached;

  const from = map.stations.find((s) => s.id === fromStationId)!;
  const to = map.stations.find((s) => s.id === toStationId)!;
  if (from.code && to.code) {
    const route = await tryDmrc(() => dmrc.route(from.code!, to.code!, DMRC_MODES[mode]));
    const live = route ? fromDmrcRoute(map, route, base) : null;
    if (live) {
      journeyCache.set(key, live);
      return live;
    }
  }
  return estimate;
}

/** DMRC's live service status per line, or `available: false` when DMRC can't be reached. */
export async function getNetworkStatus(): Promise<NetworkStatus> {
  const cached = statusCache.get("status");
  if (cached) return cached;

  const lines = await tryDmrc(() => dmrc.lines());
  const checkedAt = new Date().toISOString();
  if (!lines) return { available: false, lines: [], checkedAt };

  const status: NetworkStatus = {
    available: true,
    lines: lines.flatMap((line) => {
      const lineId = LINE_ID_BY_DMRC_CODE[line.line_code];
      if (!lineId) return [];
      const text = line.status?.trim() || "Unknown";
      return [{ lineId, status: text, isNormal: /normal/i.test(text) }];
    }),
    checkedAt,
  };
  statusCache.set("status", status);
  return status;
}
