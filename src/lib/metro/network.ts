import "server-only";

import { boundsOf, haversineM } from "./geo";
import { runningOrder } from "./running-order";
import type {
  LineSummary,
  NetworkMap,
  NetworkSource,
  Segment,
  Station,
  StationSummary,
} from "./types";

/** Straight-line distance understates real track length; this approximates curves. */
const TRACK_CURVE_FACTOR = 1.15;
/** Average running speed between stations, metres per second (45 km/h), calibrated against DMRC planner times. */
const RUN_SPEED_MPS = 12.5;
/** Time a train spends at each station, seconds. */
const DWELL_S = 25;

export const segmentKey = (lineId: string, a: string, b: string) =>
  a < b ? `${lineId}:${a}:${b}` : `${lineId}:${b}:${a}`;

/** Several operators' networks in one city, as one. */
export const joinNetworks = (...sources: NetworkSource[]): NetworkSource => ({
  lines: sources.flatMap((s) => s.lines),
  stations: sources.flatMap((s) => s.stations),
  walks: sources.flatMap((s) => s.walks ?? []),
  through: sources.flatMap((s) => s.through ?? []),
  runTimesS: Object.assign({}, ...sources.map((s) => s.runTimesS)),
  trackM: Object.assign({}, ...sources.map((s) => s.trackM)),
});

/**
 * Checks a network source for consistency and derives segments (with estimated
 * distance and time) and map bounds. Throws on inconsistent data.
 */
export function buildNetworkMap(source: NetworkSource, mainOperator: string): NetworkMap {
  const walks = source.walks ?? [];
  const stationsById = new Map(source.stations.map((s) => [s.id, s]));
  const linesById = new Map(source.lines.map((l) => [l.id, l]));
  const problems: string[] = [];

  if (stationsById.size !== source.stations.length) problems.push("duplicate station ids");
  if (linesById.size !== source.lines.length) problems.push("duplicate line ids");

  for (const line of source.lines) {
    for (const stationId of line.stationIds) {
      const station = stationsById.get(stationId);
      if (!station) problems.push(`line ${line.id} lists unknown station ${stationId}`);
      else if (!station.platforms.some((p) => p.lineId === line.id))
        problems.push(`station ${stationId} has no platform for line ${line.id}`);
    }
    if (line.loopsBackTo && !line.stationIds.includes(line.loopsBackTo))
      problems.push(`line ${line.id} loops back to ${line.loopsBackTo}, which is not on it`);
  }
  for (const station of source.stations) {
    for (const platform of station.platforms) {
      const line = linesById.get(platform.lineId);
      if (!line) problems.push(`station ${station.id} has a platform on unknown line ${platform.lineId}`);
      else if (!line.stationIds.includes(station.id))
        problems.push(`station ${station.id} is not on line ${line.id}'s station list`);
    }
  }
  for (const { fromStationId, toStationId } of walks) {
    for (const id of [fromStationId, toStationId])
      if (!stationsById.has(id)) problems.push(`a walk names unknown station ${id}`);
  }
  for (const id of (source.through ?? []).flat())
    if (!stationsById.has(id)) problems.push(`a through run names unknown station ${id}`);
  for (const [what, lists] of [["run times", source.runTimesS], ["track lengths", source.trackM]] as const) {
    for (const [lineId, list] of Object.entries(lists ?? {})) {
      const line = linesById.get(lineId);
      if (!line) problems.push(`${what} for unknown line ${lineId}`);
      else if (list.length !== runningOrder(line).length - 1)
        problems.push(`line ${lineId} has ${list.length} ${what} for ${line.stationIds.length} stations`);
    }
  }
  if (problems.length > 0) {
    throw new Error(`Invalid network:\n- ${problems.join("\n- ")}`);
  }

  const segments: Segment[] = [];
  for (const line of source.lines) {
    const ids = runningOrder(line);
    const oneWayFrom = line.loopsBackTo ? ids.indexOf(line.loopsBackTo) : Infinity;
    for (let i = 0; i < ids.length - 1; i++) {
      const from = stationsById.get(ids[i]!)!;
      const to = stationsById.get(ids[i + 1]!)!;
      const distanceM =
        source.trackM?.[line.id]?.[i] ?? Math.round(haversineM(from.location, to.location) * TRACK_CURVE_FACTOR);
      segments.push({
        id: segmentKey(line.id, from.id, to.id),
        lineId: line.id,
        fromStationId: from.id,
        toStationId: to.id,
        distanceM,
        durationS: source.runTimesS?.[line.id]?.[i] ?? Math.round(distanceM / RUN_SPEED_MPS) + DWELL_S,
        oneWay: i >= oneWayFrom,
      });
    }
  }

  return {
    lines: source.lines.map((line) => ({ ...line, operator: line.operator ?? mainOperator })),
    stations: source.stations,
    walks,
    through: source.through ?? [],
    segments,
    bounds: boundsOf(source.stations.map((s) => s.location)),
  };
}

export function toStationSummary(station: Station): StationSummary {
  const lineIds = [...new Set(station.platforms.map((p) => p.lineId))];
  return {
    id: station.id,
    code: station.code ?? null,
    name: station.name,
    area: station.area ?? null,
    location: station.location,
    lineIds,
    isInterchange: lineIds.length > 1,
  };
}

export function toLineSummary(map: NetworkMap, lineId: string): LineSummary | undefined {
  const line = map.lines.find((l) => l.id === lineId);
  if (!line) return undefined;
  const nameOf = (id: string) => map.stations.find((s) => s.id === id)?.name ?? id;
  return {
    id: line.id,
    code: line.code,
    name: line.name,
    color: line.color,
    stationCount: line.stationIds.length,
    terminals: [nameOf(line.stationIds[0]!), nameOf(line.stationIds.at(-1)!)],
  };
}
