import "server-only";

/** Up to and including this many kilometres or stations, this fare in rupees. */
type Slab = [upTo: number, fare: number];
type CheapDay = "sunday" | "national-holiday";

/** One operator's fares. The last slab of each list goes up to `Infinity`. */
export interface FareTable {
  /** What the slabs count. Stations travelled don't include the one the rider starts from. */
  by: "km" | "stations";
  everyday: Slab[];
  reduced?: { on: CheapDay[]; slabs: Slab[] };
  /** Ids of lines priced on their own, which this table doesn't cover. */
  excludes?: string[];
}

export interface Ride {
  lineIds: string[];
  stations: number;
  distanceM: number;
}

const NATIONAL_HOLIDAYS = ["01-26", "08-15", "10-02"];
/** A moment in time as a date whose UTC fields read as India's clock. */
const inIndia = (at: Date) => new Date(at.getTime() + 330 * 60_000);

const isDay: Record<CheapDay, (at: Date) => boolean> = {
  sunday: (at) => inIndia(at).getUTCDay() === 0,
  "national-holiday": (at) => NATIONAL_HOLIDAYS.includes(inIndia(at).toISOString().slice(5, 10)),
};

/** The line that keeps a ride from being priced, if one does. */
export const unpricedLine = (table: FareTable, ride: Ride): string | undefined =>
  ride.lineIds.find((id) => table.excludes?.includes(id));

/** What a ride costs on a day, or null when the table doesn't cover one of its lines. */
export function fareOf(table: FareTable, ride: Ride, at: Date): number | null {
  if (unpricedLine(table, ride)) return null;
  const { reduced } = table;
  const slabs = reduced?.on.some((day) => isDay[day](at)) ? reduced.slabs : table.everyday;
  const amount = table.by === "km" ? ride.distanceM / 1000 : ride.stations;
  return slabs.find(([upTo]) => amount <= upTo)![1];
}
