// What the REST API serves: journeys and line status. DMRC's live API is tried
// first; when Cloudflare blocks it, journeys fall back to the bundled network.
import "server-only";

import { createDmrcClient, DmrcError, type DmrcRouteMode } from "./dmrc/client";
import { formatStationName, LINE_ID_BY_DMRC_CODE } from "./dmrc/names";
import type { DmrcRoute } from "./dmrc/schemas";
import { estimateFare, nmrcFare } from "./fare";
import { getNetwork } from "./network";
import { findRoute, INTERCHANGE_S, type PlannedRoute } from "./routing";
import type { Journey, JourneyLeg, NetworkMap, NetworkStatus, Operator, RouteMode } from "./types";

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

/** The part of a trip that DMRC runs, as its planner answered it. */
interface DmrcPart {
  legs: JourneyLeg[];
  fare: number;
  durationS: number;
}

/** Converts DMRC's planner answer to our ids, or null if it names stations we don't know. */
function fromDmrcRoute(map: NetworkMap, route: DmrcRoute): DmrcPart | null {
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
  return { legs, fare: route.fare, durationS: parseDuration(route.total_time) };
}

const operatorOf = (map: NetworkMap, lineId: string): Operator =>
  map.lines.find((l) => l.id === lineId)?.operator ?? "DMRC";

/**
 * A planned route as the API's answer. The two operators meet at one walk, so a trip has at most one
 * part with each; `live` is DMRC's own answer for its part.
 */
function toJourney(
  map: NetworkMap,
  base: Pick<Journey, "fromStationId" | "toStationId" | "mode">,
  route: PlannedRoute,
  live: DmrcPart | null,
): Journey {
  const now = new Date();
  const byDmrc = route.legs.filter((l) => operatorOf(map, l.lineId) === "DMRC");
  const planned = route.legs.map(({ lineId, stationIds, durationS, towards }): JourneyLeg => {
    return { lineId, stationIds, durationS, towards, platform: null };
  });
  const legs = live
    ? planned.flatMap((leg, i) => (route.legs[i] === byDmrc[0] ? live.legs : byDmrc.includes(route.legs[i]!) ? [] : [leg]))
    : planned;

  const tickets = [...new Set(route.legs.map((l) => operatorOf(map, l.lineId)))].map((operator) => {
    if (operator === "NMRC") {
      return { operator, amount: nmrcFare(countStops(route.legs.filter((l) => !byDmrc.includes(l))), now) };
    }
    if (live) return { operator, amount: live.fare };
    // Airport Express is priced on its own, and those fares aren't in the slabs.
    if (byDmrc.some((l) => l.lineId === "airport-express")) return null;
    return { operator, amount: estimateFare(byDmrc.reduce((sum, l) => sum + l.distanceM, 0), now) };
  });
  const known = tickets.length > 0 && tickets.every((t) => t !== null);
  const estimated = byDmrc.length > 0 && !live;
  const dmrcS = byDmrc.reduce((sum, l) => sum + l.durationS, 0) + Math.max(0, byDmrc.length - 1) * INTERCHANGE_S;

  return {
    ...base,
    source: estimated ? "estimate" : "official",
    fare: known
      ? { amount: tickets.reduce((sum, t) => sum + t.amount, 0), currency: "INR", estimated, tickets }
      : null,
    durationS: live ? route.durationS - dmrcS + live.durationS : route.durationS,
    distanceM: live ? null : route.distanceM,
    stationCount: countStops(legs),
    interchanges: Math.max(0, legs.length - 1),
    legs,
    walks: route.walks,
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
  const route = findRoute(map, fromStationId, toStationId, mode);

  // DMRC only plans on its own lines: ask it for the stretch between the first and the last of them.
  const byDmrc = route.legs.filter((l) => operatorOf(map, l.lineId) === "DMRC");
  const codeOf = (id: string | undefined) => map.stations.find((s) => s.id === id)?.code;
  const from = codeOf(byDmrc[0]?.stationIds[0]);
  const to = codeOf(byDmrc.at(-1)?.stationIds.at(-1));
  if (!live || !from || !to) return toJourney(map, base, route, null);

  const key = `${fromStationId}:${toStationId}:${mode}`;
  const cached = journeyCache.get(key);
  if (cached) return cached;

  const answer = await tryDmrc(() => dmrc.route(from, to, DMRC_MODES[mode]));
  const part = answer && fromDmrcRoute(map, answer);
  const journey = toJourney(map, base, route, part);
  if (part) journeyCache.set(key, journey);
  return journey;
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
