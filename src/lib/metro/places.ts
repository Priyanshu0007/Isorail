import type { PlaceEntry } from "./cities/define";
import { haversineM } from "./geo";
import type { Place, Station } from "./types";

/** Further from its station than this, a place isn't near the metro. */
const NEAR_M = 2000;

/** The public places near the metro, each with the station closest to it. */
export function placesNear(places: PlaceEntry[], stations: Station[]): Place[] {
  return places.map(([name, kind, lat, lng, major = false]) => {
    const location = { lat, lng };
    const [nearest] = stations
      .map((s) => ({ stationId: s.id, distanceM: Math.round(haversineM(location, s.location)) }))
      .sort((a, b) => a.distanceM - b.distanceM);
    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    return { id, name, kind, location, major, ...nearest! };
  }).filter((p) => p.distanceM <= NEAR_M);
}
