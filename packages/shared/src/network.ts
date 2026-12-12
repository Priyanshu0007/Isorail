import { boundsOf, haversineM } from './geo';
import {
  NetworkSourceSchema,
  type NetworkMap,
  type NetworkSourceInput,
  type NetworkSummary,
  type Segment,
} from './schemas';

/** Straight-line distance understates real track length; this approximates curves. */
const TRACK_CURVE_FACTOR = 1.15;
/** Average running speed between stations, metres per second (~36 km/h). */
const RUN_SPEED_MPS = 10;
/** Time a train spends at each station, seconds. */
const DWELL_S = 30;

export const segmentKey = (lineId: string, a: string, b: string) =>
  a < b ? `${lineId}:${a}:${b}` : `${lineId}:${b}:${a}`;

/**
 * Validates a network source and derives what clients need: segments with
 * estimated distance/time, and the map bounds. Throws if the data is inconsistent.
 */
export function buildNetworkMap(input: NetworkSourceInput): NetworkMap {
  const source = NetworkSourceSchema.parse(input);
  const stationsById = new Map(source.stations.map((s) => [s.id, s]));
  const linesById = new Map(source.lines.map((l) => [l.id, l]));
  const problems: string[] = [];

  if (stationsById.size !== source.stations.length) problems.push('duplicate station ids');
  if (linesById.size !== source.lines.length) problems.push('duplicate line ids');

  for (const line of source.lines) {
    for (const stationId of line.stationIds) {
      const station = stationsById.get(stationId);
      if (!station) problems.push(`line ${line.id} lists unknown station ${stationId}`);
      else if (!station.platforms.some((p) => p.lineId === line.id))
        problems.push(`station ${stationId} has no platform for line ${line.id}`);
    }
  }
  for (const station of source.stations) {
    for (const platform of station.platforms) {
      const line = linesById.get(platform.lineId);
      if (!line) problems.push(`station ${station.id} has platform on unknown line ${platform.lineId}`);
      else if (!line.stationIds.includes(station.id))
        problems.push(`station ${station.id} is not on line ${line.id}'s station list`);
    }
  }
  if (problems.length > 0) {
    throw new Error(`Invalid network "${source.network.id}":\n- ${problems.join('\n- ')}`);
  }

  const segments: Segment[] = [];
  for (const line of source.lines) {
    const ids = line.isLoop ? [...line.stationIds, line.stationIds[0]!] : line.stationIds;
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
        durationS: Math.round(distanceM / RUN_SPEED_MPS) + DWELL_S,
      });
    }
  }

  return {
    ...source,
    segments,
    bounds: boundsOf(source.stations.map((s) => s.location)),
  };
}

export function summarizeNetwork(map: NetworkMap): NetworkSummary {
  return { ...map.network, lineCount: map.lines.length, stationCount: map.stations.length };
}
