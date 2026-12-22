// Domain types for the metro network and the REST API's response shapes.
// Type-only: safe to import from client components.

export interface LatLng {
  lat: number;
  lng: number;
}

/** Each has its own fares, so a trip on both lines needs two tickets. */
export type Operator = "DMRC" | "NMRC";

export type PlatformLevel = "underground" | "at-grade" | "elevated";

export interface DataSource {
  name: string;
  url: string;
  /** ISO 8601 time of the last import. */
  syncedAt: string;
}

export interface Network {
  id: string;
  name: string;
  operator: string;
  city: string;
  /** ISO 3166-1 alpha-2 */
  country: string;
  timezone: string;
  center: LatLng;
  source?: DataSource;
}

export interface Line {
  id: string;
  /** Short code shown on badges, e.g. "YL". */
  code: string;
  name: string;
  /** `#rrggbb` */
  color: string;
  /** Who runs the line and sells its tickets; DMRC unless given. */
  operator?: Operator;
  /** Station ids in running order. */
  stationIds: string[];
  /** True when the last station connects back to the first. */
  isLoop: boolean;
  /**
   * Set when the line ends in a one-way loop: after the last station, trains carry on to this
   * one. From here to the end of `stationIds` they only run in that order.
   */
  loopsBackTo?: string;
}

export interface Platform {
  lineId: string;
  level: PlatformLevel;
  /** Metres relative to street level: negative is underground. */
  elevationM: number;
}

export interface Station {
  id: string;
  /** DMRC's own station code (e.g. `RCK`), used to call its live API. */
  code?: string;
  name: string;
  /** The town, where riders know it better than the station: "Greater Noida". Searchable. */
  area?: string;
  location: LatLng;
  /** One entry per line serving the station; more than one means an interchange. */
  platforms: Platform[];
}

/** Two stations joined by a walkway, where riders change between lines on foot. */
export interface WalkLink {
  fromStationId: string;
  toStationId: string;
  /** The way across, e.g. "covered skywalk". */
  via: string;
  distanceM: number;
  durationS: number;
}

export interface NetworkSource {
  network: Network;
  lines: Line[];
  stations: Station[];
  walks: WalkLink[];
  /** Published seconds from each station to the next, by line id. Other lines get estimates. */
  runTimesS?: Record<string, number[]>;
}

/** A track section between two adjacent stations on one line. */
export interface Segment {
  id: string;
  lineId: string;
  fromStationId: string;
  toStationId: string;
  distanceM: number;
  durationS: number;
  /** Trains only run from `fromStationId` to `toStationId`. */
  oneWay: boolean;
}

export interface Bounds {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

export interface NetworkMap extends NetworkSource {
  segments: Segment[];
  bounds: Bounds;
}

export const ROUTE_MODES = ["fastest", "least-interchanges"] as const;
export type RouteMode = (typeof ROUTE_MODES)[number];

// ---------------------------------------------------------------------------
// REST API response shapes
// ---------------------------------------------------------------------------

export interface ApiError {
  error: { code: string; message: string };
}

/** `GET /api/network`: everything the map needs in one cacheable payload. */
export interface NetworkResponse {
  network: Network;
  lines: Line[];
  stations: Station[];
  walks: WalkLink[];
  bounds: Bounds;
}

export type PlaceKind =
  | "airport" | "campus" | "fort" | "gate" | "gurdwara" | "hospital" | "lotus" | "mall" | "market" | "minar" | "mosque"
  | "observatory" | "offices" | "palace" | "park" | "railway" | "stadium" | "temple" | "tomb" | "wheel";

/** A well-known public place and the metro station closest to it. */
export interface Place {
  id: string;
  name: string;
  kind: PlaceKind;
  location: LatLng;
  /** Known to everyone, so shown before the rest. */
  major: boolean;
  stationId: string;
  /** In a straight line, not on foot. */
  distanceM: number;
}

/** `GET /api/places` */
export interface PlacesResponse {
  places: Place[];
}

export interface LineSummary {
  id: string;
  code: string;
  name: string;
  color: string;
  stationCount: number;
  /** First and last station names, in running order. */
  terminals: [string, string];
}

/** A station with the lines that serve it resolved. */
export interface StationSummary {
  id: string;
  code: string | null;
  name: string;
  area: string | null;
  location: LatLng;
  lineIds: string[];
  isInterchange: boolean;
}

export interface StationNeighbour {
  lineId: string;
  previous: StationSummary | null;
  next: StationSummary | null;
}

export interface StationDetail extends StationSummary {
  platforms: Platform[];
  neighbours: StationNeighbour[];
}

export interface NearbyStation extends StationSummary {
  distanceM: number;
}

export interface JourneyLeg {
  lineId: string;
  /** Station ids ridden through, boarding and alighting stations included. */
  stationIds: string[];
  durationS: number;
  /** Terminus the train is heading to. */
  towards: string | null;
  /** Only known when DMRC answered. */
  platform: string | null;
}

/** A walk between two stations, in the direction it is walked. */
export interface JourneyWalk extends WalkLink {
  /** Waiting for the train after it; 0 when the trip starts or ends with the walk. */
  waitS: number;
}

export interface Fare {
  /** The whole trip. */
  amount: number;
  currency: "INR";
  /** True when any part was computed from DMRC's distance slabs instead of its planner. */
  estimated: boolean;
  /** One entry per ticket, in travel order. */
  tickets: { operator: Operator; amount: number }[];
}

/** `GET /api/route` */
export interface Journey {
  fromStationId: string;
  toStationId: string;
  mode: RouteMode;
  /**
   * `official`: times and fares are the operators' own, from DMRC's planner and NMRC's published
   * tables. `estimate`: DMRC didn't answer, so its part is planned from the bundled network.
   */
  source: "official" | "estimate";
  /** Null when no fare can be given (e.g. Airport Express while offline). */
  fare: Fare | null;
  durationS: number;
  distanceM: number | null;
  /** Stops ridden, not counting the starting station. */
  stationCount: number;
  interchanges: number;
  /** The trains ridden. */
  legs: JourneyLeg[];
  /** The walks between stations, before, between or after the trains. */
  walks: JourneyWalk[];
  /** ISO 8601 */
  plannedAt: string;
}

export interface LineStatus {
  lineId: string;
  /** DMRC's wording, e.g. "Normal Service". */
  status: string;
  isNormal: boolean;
}

/** `GET /api/status` */
export interface NetworkStatus {
  available: boolean;
  lines: LineStatus[];
  /** ISO 8601 */
  checkedAt: string;
}
