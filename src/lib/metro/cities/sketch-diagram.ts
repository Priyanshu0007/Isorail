import { haversineM } from "../geo";
import { runningOrder } from "../running-order";
import type { Diagram, NetworkMap } from "../types";

/** Units between neighbouring stations, as in a diagram drawn by hand. */
const GAP = 2;

/**
 * A diagram for a city that has none yet: every station where it really is, scaled so that
 * neighbours sit about as far apart as in a hand-drawn one.
 */
export function sketchDiagram({ lines, stations, segments, bounds }: NetworkMap): Diagram {
  const stationsById = new Map(stations.map((s) => [s.id, s]));
  const metresPerDegree = haversineM({ lat: 0, lng: 0 }, { lat: 1, lng: 0 });
  const squeeze = Math.cos((((bounds.minLat + bounds.maxLat) / 2) * Math.PI) / 180);
  const gaps = segments
    .map((s) => haversineM(stationsById.get(s.fromStationId)!.location, stationsById.get(s.toStationId)!.location))
    .sort((a, b) => a - b);
  const unitsPerDegree = (GAP / gaps[Math.floor(gaps.length / 2)]!) * metresPerDegree;
  return {
    lines: Object.fromEntries(
      lines.map((line) => [
        line.id,
        runningOrder(line).map((id) => {
          const { lat, lng } = stationsById.get(id)!.location;
          return [id, (lng - bounds.minLng) * squeeze * unitsPerDegree, (bounds.maxLat - lat) * unitsPerDegree];
        }),
      ]),
    ),
  };
}
