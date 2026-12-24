import type { LatLng } from "@/lib/metro/types";

import type { Coord } from "../track";
import type { TripSpot } from "./trip-plan";

/** What a map needs to show a trip under way. Null when the rider is only planning. */
export interface Guide {
  spot: TripSpot;
  location: LatLng;
  /** Still on the way to the first station, so `spot` is where the trip starts. */
  approaching: boolean;
  /** Not at `spot`: on the way to it, or on another train. Only the street map can show where. */
  offTrip: boolean;
  onFoot: boolean;
  /** From the rider's location rather than the timetable. */
  sure: boolean;
  /** The track behind them, for the street map. */
  ridden: Coord[][];
  /** The camera stays with the rider until they move the map themselves. */
  following: boolean;
  onFollow: (following: boolean) => void;
}
