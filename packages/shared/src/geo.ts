import type { Bounds, LatLng, Station } from './schemas';

const EARTH_RADIUS_M = 6_371_008.8;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Great-circle distance in metres. */
export function haversineM(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function boundsOf(points: LatLng[]): Bounds {
  if (points.length === 0) throw new Error('boundsOf needs at least one point');
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  for (const { lat, lng } of points) {
    minLat = Math.min(minLat, lat);
    maxLat = Math.max(maxLat, lat);
    minLng = Math.min(minLng, lng);
    maxLng = Math.max(maxLng, lng);
  }
  return { minLat, maxLat, minLng, maxLng };
}

/**
 * Projects lat/lng to flat x/y metres from the bounds' south-west corner
 * (equirectangular; accurate enough at city scale). y grows northwards.
 * Shared by the 2D and 3D renderers so both views line up.
 */
export function projectToMeters(point: LatLng, bounds: Bounds): { x: number; y: number } {
  const midLat = toRad((bounds.minLat + bounds.maxLat) / 2);
  const x = toRad(point.lng - bounds.minLng) * EARTH_RADIUS_M * Math.cos(midLat);
  const y = toRad(point.lat - bounds.minLat) * EARTH_RADIUS_M;
  return { x, y };
}

export interface NearbyStation {
  station: Station;
  distanceM: number;
}

export function nearestStations(stations: Station[], point: LatLng, limit = 5): NearbyStation[] {
  return stations
    .map((station) => ({ station, distanceM: Math.round(haversineM(point, station.location)) }))
    .sort((a, b) => a.distanceM - b.distanceM)
    .slice(0, limit);
}
