// What a city's folder provides. Everything Isorail knows about a city is in its `CityDefinition`;
// nothing outside the folder names it.
import "server-only";

import type { Fares } from "../fare";
import type {
  City, Diagram, JourneyLeg, LineStatus, NetworkMap, NetworkSource, Operator, PhoneView, PlaceKind, RouteMode, Station,
} from "../types";

export interface OperatorDefinition extends Operator {
  fares: Fares;
  /**
   * Which figures are the operator's own, taken from what it publishes: `all` for its fares and
   * `runTimesS`, `fares` when the times are estimates. The app labels the rest as estimates. Slabs by
   * the kilometre only count when `trackM` is the operator's own too.
   */
  published: "all" | "fares" | "none";
}

/** `major` places are known to everyone, so they show before the rest. */
export type PlaceEntry = [name: string, kind: PlaceKind, lat: number, lng: number, major?: true];

/** An operator's own answer for its part of a trip. */
export interface LiveAnswer {
  legs: JourneyLeg[];
  fare: number;
  durationS: number;
}

/** An operator's live planner. It may be down at any time, so both calls give null instead of throwing. */
export interface LiveSource {
  /** The `id` of the operator whose lines it knows. */
  operator: string;
  route(map: NetworkMap, from: Station, to: Station, mode: RouteMode): Promise<LiveAnswer | null>;
  status(): Promise<LineStatus[] | null>;
}

export interface CityDefinition extends City {
  /** See `CitySummary`. It stands on a ground line at y = 27, so the icons line up in a list. */
  icon: string;
  /** The first one runs every line that doesn't name another. */
  operators: OperatorDefinition[];
  network: NetworkSource;
  /** Without one, the diagram is sketched from the stations' coordinates. */
  diagram?: Diagram;
  /** Only for a network too big for a phone to show whole. */
  phoneView?: PhoneView;
  /** Public places near the metro, for the 3D view. */
  places: PlaceEntry[];
  live?: LiveSource;
  /** What the city's home page says that can't be worked out from the data. */
  landing: {
    /** The trip on show before anyone picks one. */
    example: { from: string; to: string };
    /** Shows that part of a name is enough: what is typed, and a station it finds. */
    search: { typed: string; finds: string };
    /** Where times and fares come from, in a sentence or two. */
    fares: string;
    /** Where the station and line data come from, for the footer. */
    sources: string;
  };
}
