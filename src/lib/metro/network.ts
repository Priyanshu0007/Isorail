import "server-only";

import { delhiDmrc } from "./data/delhi-dmrc";
import { nmrcAqua } from "./data/nmrc-aqua";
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

/**
 * Checks a network source for consistency and derives segments (with estimated
 * distance and time) and map bounds. Throws on inconsistent data.
 */
export function buildNetworkMap(source: NetworkSource): NetworkMap {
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
  for (const { fromStationId, toStationId } of source.walks) {
    for (const id of [fromStationId, toStationId])
      if (!stationsById.has(id)) problems.push(`a walk names unknown station ${id}`);
  }
  for (const [lineId, times] of Object.entries(source.runTimesS ?? {})) {
    const line = linesById.get(lineId);
    if (!line) problems.push(`run times for unknown line ${lineId}`);
    else if (times.length !== runningOrder(line).length - 1)
      problems.push(`line ${lineId} has ${times.length} run times for ${line.stationIds.length} stations`);
  }
  if (problems.length > 0) {
    throw new Error(`Invalid network "${source.network.id}":\n- ${problems.join("\n- ")}`);
  }

  const segments: Segment[] = [];
  for (const line of source.lines) {
    const ids = runningOrder(line);
    const oneWayFrom = line.loopsBackTo ? ids.indexOf(line.loopsBackTo) : Infinity;
    for (let i = 0; i < ids.length - 1; i++) {
      const from = stationsById.get(ids[i]!)!;
      const to = stationsById.get(ids[i + 1]!)!;
      const distanceM = Math.round(haversineM(from.location, to.location) * TRACK_CURVE_FACTOR);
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

  return { ...source, segments, bounds: boundsOf(source.stations.map((s) => s.location)) };
}

let cached: NetworkMap | undefined;

/** The Delhi Metro and the Noida Metro's Aqua Line as one network, built once per server process. */
export function getNetwork(): NetworkMap {
  cached ??= buildNetworkMap({
    ...nmrcAqua,
    network: delhiDmrc.network,
    lines: [...delhiDmrc.lines, ...nmrcAqua.lines],
    stations: [...delhiDmrc.stations, ...nmrcAqua.stations],
  });
  return cached;
}

export function getStation(id: string): Station | undefined {
  return getNetwork().stations.find((s) => s.id === id);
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
