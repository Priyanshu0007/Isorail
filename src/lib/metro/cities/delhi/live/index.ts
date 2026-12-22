// DMRC's own planner and line status. Cloudflare often blocks servers, so after a failure it is left
// alone for a while and every call may give null.
import "server-only";

import type { JourneyLeg, NetworkMap, RouteMode } from "../../../types";
import type { LiveAnswer, LiveSource } from "../../define";
import { createDmrcClient, DmrcError, type DmrcRouteMode } from "./client";
import { formatStationName, LINE_ID_BY_DMRC_CODE } from "./names";
import type { DmrcRoute } from "./schemas";

const dmrc = createDmrcClient();

/** After DMRC fails, skip it for this long so every request isn't a 4 s timeout. */
const BACKOFF_MS = 2 * 60_000;
let blockedUntil = 0;

/** Calls DMRC unless it failed recently; returns null instead of throwing. */
async function attempt<T>(call: () => Promise<T>): Promise<T | null> {
  if (Date.now() < blockedUntil) return null;
  try {
    return await call();
  } catch (err) {
    if (err instanceof DmrcError) {
      blockedUntil = Date.now() + BACKOFF_MS;
      console.warn(`[dmrc] ${err.message}; using bundled data for ${BACKOFF_MS / 1000}s`);
      return null;
    }
    throw err;
  }
}

const MODES: Record<RouteMode, DmrcRouteMode> = {
  fastest: "least-distance",
  "least-interchanges": "minimum-interchange",
};

/** "0:15:55" → 955 */
function parseDuration(text: string): number {
  const parts = text.split(":").map(Number);
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  return parts.reduce((total, n) => total * 60 + n, 0);
}

/** Converts DMRC's planner answer to our ids, or null if it names stations we don't know. */
function toAnswer(map: NetworkMap, route: DmrcRoute): LiveAnswer | null {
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

export const dmrcLive: LiveSource = {
  operator: "DMRC",

  async route(map, { code: from }, { code: to }, mode) {
    if (!from || !to) return null;
    const answer = await attempt(() => dmrc.route(from, to, MODES[mode]));
    return answer && toAnswer(map, answer);
  },

  async status() {
    const lines = await attempt(() => dmrc.lines());
    return (
      lines?.flatMap((line) => {
        const lineId = LINE_ID_BY_DMRC_CODE[line.line_code];
        if (!lineId) return [];
        const text = line.status?.trim() || "Unknown";
        return [{ lineId, status: text, isNormal: /normal/i.test(text) }];
      }) ?? null
    );
  },
};
