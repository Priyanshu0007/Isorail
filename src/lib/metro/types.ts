// Domain types for the metro network and the REST API's response shapes.
// Type-only: safe to import from client components.

export interface LatLng {
  lat: number;
  lng: number;
}

/** Who runs a line and sells its tickets. Each has its own fares, so a trip with two needs two tickets. */
export interface Operator {
  /** Its short form, shown beside fares: "DMRC". */
  id: string;
  /** What riders call it: "Noida Metro". */
  name: string;
}

export type PlatformLevel = "underground" | "at-grade" | "elevated";

/** A city with a metro. Its `id` is its place in the address: `/jaipur`. */
export interface City {
  id: string;
  name: string;
  /** What riders call the network: "Jaipur Metro". */
  metro: string;
  center: LatLng;
}

/** What the city switcher shows. */
export interface CitySummary extends City {
  /** Lines as riders count them: a branch belongs to its trunk. */
  lineCount: number;
  stationCount: number;
  /** A landmark riders know the city by: the `d` of an SVG path, drawn as lines on a 32 × 32 grid. */
  icon: string;
}

export interface Line {
  id: string;
  /** Short code shown on badges, e.g. "YL". */
  code: string;
  name: string;
  /** `#rrggbb` */
  color: string;
  /** The `id` of its operator. */
  operator: string;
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
  /** The operator's own station code (e.g. `RCK`), if riders can meet it. Searchable. */
  code?: string;
  name: string;
  /** The town or another name riders know it by: "Greater Noida", "Tollygunge". Searchable. */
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

/**
 * Where trains carry on from one line onto another, so riders stay on board: the stations before,
 * at and after the join. It works both ways.
 */
export type ThroughRun = [before: string, join: string, after: string];

/** A line as a city's data lists it. */
export interface LineSource extends Omit<Line, "operator"> {
  /** The city's first operator unless given. */
  operator?: string;
}

export interface NetworkSource {
  lines: LineSource[];
  stations: Station[];
  /** None unless given. */
  walks?: WalkLink[];
  /** None unless given. */
  through?: ThroughRun[];
  /** Published seconds from each station to the next, by line id. Other lines get estimates. */
  runTimesS?: Record<string, number[]>;
  /** Metres of track from each station to the next, by line id. Other lines get estimates. */
  trackM?: Record<string, number[]>;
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

/** A city's network, checked and ready to plan on. */
export interface NetworkMap {
  lines: Line[];
  stations: Station[];
  walks: WalkLink[];
  through: ThroughRun[];
  segments: Segment[];
  bounds: Bounds;
}

/** A point of a diagram, in its own units: right, then down. */
export type Pt = [x: number, y: number];
export type Stop = [stationId: string, x: number, y: number];

export interface Area {
  x1: number;
  x2: number;
  y1: number;
  y2: number;
}

/**
 * How a city's network is laid out as a line diagram, in the diagram and 3D views. Two stations next
 * to each other are about two units apart.
 */
export interface Diagram {
  /**
   * Each line in running order: `[x, y]` is a bend, `[id, x, y]` a station. Interchanges, ends and
   * bends are placed by hand; the stations in between are spaced evenly.
   */
  lines: Record<string, (Pt | Stop)[]>;
  /** The part a phone opens on, for a network too big to read there whole. */
  opensOn?: Area;
  /** The river riders know the city by, drawn in the 3D view. At most eight points. */
  water?: { name: string; path: Pt[]; nameAt: Pt };
}

/** Where the street map opens on a phone. */
export interface PhoneView {
  center: LatLng;
  zoom: number;
}

export const ROUTE_MODES = ["fastest", "least-interchanges"] as const;
export type RouteMode = (typeof ROUTE_MODES)[number];

// ---------------------------------------------------------------------------
// REST API response shapes
// ---------------------------------------------------------------------------

export interface ApiError {
  error: { code: string; message: string };
}

/** `GET /api/cities` */
export interface CitiesResponse {
  cities: CitySummary[];
}

/** `GET /api/{city}/network`: everything the map needs in one cacheable payload. */
export interface NetworkResponse {
  city: City;
  operators: Operator[];
  lines: Line[];
  stations: Station[];
  walks: WalkLink[];
  bounds: Bounds;
  diagram: Diagram;
  /** Null when a phone can show the whole network. */
  phoneView: PhoneView | null;
}

export type PlaceKind =
  | "airport" | "campus" | "facade" | "fort" | "gate" | "gurdwara" | "hospital" | "lotus" | "mall" | "market"
  | "mausoleum" | "minar" | "mosque" | "observatory" | "offices" | "palace" | "park" | "railway" | "stadium" | "temple" | "tomb" | "wheel";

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

/** `GET /api/{city}/places` */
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
  /** Only known when the operator's live planner answered. */
  platform: string | null;
  /** True when it is the same train as the leg before, carrying on along another line. */
  staysOn?: boolean;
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
  /** True when any ticket's price is an estimate. */
  estimated: boolean;
  /** One entry per ticket, in travel order. */
  tickets: { operator: string; amount: number }[];
}

export interface Estimate {
  operator: string;
  /** What is estimated: only the time, where the fare is the operator's own. */
  of: "time" | "time-and-fare";
  /** `no-answer`: its live planner didn't answer. `unconfirmed`: its own figures aren't known. */
  reason: "no-answer" | "unconfirmed";
}

/** `GET /api/{city}/journey` */
export interface Journey {
  fromStationId: string;
  toStationId: string;
  mode: RouteMode;
  /**
   * `official`: times and fares are the operators' own, from a live planner or published tables.
   * `estimate`: at least one operator's part is worked out from the bundled network.
   */
  source: "official" | "estimate";
  /** The operators whose part is an estimate, and why. */
  estimates: Estimate[];
  /** Null when no fare can be given. */
  fare: Fare | null;
  /** The line whose fares aren't known, when that is why there is no fare. */
  unpricedLineId: string | null;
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
  /** The operator's wording, e.g. "Normal Service". */
  status: string;
  isNormal: boolean;
}

/** `GET /api/{city}/status` */
export interface NetworkStatus {
  /** False when the city has no live status, or it can't be reached. */
  available: boolean;
  /** Whose lines it covers. */
  operator: string | null;
  lines: LineStatus[];
  /** ISO 8601 */
  checkedAt: string;
}
