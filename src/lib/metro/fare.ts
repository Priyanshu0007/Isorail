import "server-only";

/** Up to and including this many kilometres or stations, this fare in rupees. */
type Slab = [upTo: number, fare: number];
type CheapDay = "sunday" | "national-holiday";

/** Fares by how far the rider goes. The last slab of each list goes up to `Infinity`. */
export interface FareTable {
  /** What the slabs count. Stations travelled don't include the one the rider starts from. */
  by: "km" | "stations";
  everyday: Slab[];
  reduced?: { on: CheapDay[]; slabs: Slab[] };
  /**
   * Set when a ride on several lines costs what each line costs, added up. Lines not named here are
   * priced from `everyday`.
   */
  eachLine?: Record<string, Slab[]>;
  /** Trips the operator prices off its own slabs, whichever way round. */
  exceptions?: [stationId: string, stationId: string, fare: number][];
  /** Ids of lines priced on their own, which this table doesn't cover. */
  excludes?: string[];
}

/**
 * An operator's own station-to-station chart. Each station is followed by its fares to the stations
 * listed before it, in the same order: one digit each, in tens of rupees.
 */
export interface FareChart {
  by: "chart";
  tens: Record<string, string>;
}

export type Fares = FareTable | FareChart;

export interface Ride {
  from: string;
  to: string;
  /** The trains, in travel order. */
  legs: { lineId: string; stations: number; distanceM: number }[];
}

const NATIONAL_HOLIDAYS = ["01-26", "08-15", "10-02"];
/** A moment in time as a date whose UTC fields read as India's clock. */
const inIndia = (at: Date) => new Date(at.getTime() + 330 * 60_000);

const isDay: Record<CheapDay, (at: Date) => boolean> = {
  sunday: (at) => inIndia(at).getUTCDay() === 0,
  "national-holiday": (at) => NATIONAL_HOLIDAYS.includes(inIndia(at).toISOString().slice(5, 10)),
};

/** The line that keeps a ride from being priced, if one does. */
export const unpricedLine = (fares: Fares, ride: Ride): string | undefined =>
  fares.by === "chart" ? undefined : ride.legs.find((l) => fares.excludes?.includes(l.lineId))?.lineId;

function chartFare({ tens }: FareChart, from: string, to: string): number {
  const order = Object.keys(tens);
  const [first, second] = [order.indexOf(from), order.indexOf(to)].sort((a, b) => a - b) as [number, number];
  return first === second ? 0 : Number(tens[order[second]!]![first]) * 10;
}

const slabFare = (slabs: Slab[], by: FareTable["by"], legs: Ride["legs"]) => {
  const amount = legs.reduce((sum, l) => sum + (by === "km" ? l.distanceM / 1000 : l.stations), 0);
  return slabs.find(([upTo]) => amount <= upTo)![1];
};

/** What a ride costs on a day, or null when the fares don't cover one of its lines. */
export function fareOf(fares: Fares, ride: Ride, at: Date): number | null {
  if (fares.by === "chart") return chartFare(fares, ride.from, ride.to);
  if (unpricedLine(fares, ride)) return null;
  const { by, reduced, eachLine, exceptions } = fares;
  const exception = exceptions?.find(([a, b]) => (a === ride.from && b === ride.to) || (b === ride.from && a === ride.to));
  if (exception) return exception[2];
  const slabs = reduced?.on.some((day) => isDay[day](at)) ? reduced.slabs : fares.everyday;
  if (!eachLine) return slabFare(slabs, by, ride.legs);
  return ride.legs.reduce((sum, leg) => sum + slabFare(eachLine[leg.lineId] ?? slabs, by, [leg]), 0);
}
