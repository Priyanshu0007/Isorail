// The browser's location, with the reasons it can fail told apart.
import { haversineM } from "@/lib/metro/geo";
import type { LatLng, Station } from "@/lib/metro/types";

/** `denied`: the rider, or their phone's settings, said no. `unavailable`: no answer in time, or no support. */
export type LocationProblem = "denied" | "unavailable";

export class LocationError extends Error {
  constructor(readonly problem: LocationProblem) {
    super(`Location ${problem}`);
    this.name = "LocationError";
  }
}

/** A location and how many metres it may be out. */
export interface Fix extends LatLng {
  accuracyM: number;
  /** When it was taken, in ms. */
  at: number;
}

export const toFix = ({ coords, timestamp }: GeolocationPosition): Fix => ({
  lat: coords.latitude,
  lng: coords.longitude,
  accuracyM: coords.accuracy,
  at: timestamp,
});

/** Asks where the rider is. The browser asks them for permission the first time. */
export function currentLocation(options?: PositionOptions): Promise<Fix> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) return reject(new LocationError("unavailable"));
    navigator.geolocation.getCurrentPosition(
      (position) => resolve(toFix(position)),
      (error) => reject(new LocationError(error.code === error.PERMISSION_DENIED ? "denied" : "unavailable")),
      { timeout: 12_000, maximumAge: 30_000, ...options },
    );
  });
}

/** Whether the rider has already said yes, so there is nothing to explain first. */
export async function locationAllowed(): Promise<boolean> {
  try {
    return (await navigator.permissions.query({ name: "geolocation" })).state === "granted";
  } catch {
    return false;
  }
}

/** The closest station. Worked out here, so the location never leaves the phone. */
export function nearestStation(stations: Station[], at: LatLng): { station: Station; distanceM: number } | null {
  let best: { station: Station; distanceM: number } | null = null;
  for (const station of stations) {
    const distanceM = haversineM(at, station.location);
    if (!best || distanceM < best.distanceM) best = { station, distanceM };
  }
  return best;
}
