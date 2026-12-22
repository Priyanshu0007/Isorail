import "server-only";

/**
 * DMRC distance-based fares in rupees, as revised in August 2025, used only
 * when DMRC's own planner can't be reached. Each slab is [up to km, fare].
 * Airport Express is priced separately and is not covered.
 */
const WEEKDAY_SLABS: [number, number][] = [
  [2, 11],
  [5, 21],
  [12, 32],
  [21, 43],
  [32, 54],
  [Infinity, 64],
];
const SUNDAY_SLABS: [number, number][] = [
  [2, 11],
  [5, 11],
  [12, 21],
  [21, 32],
  [32, 43],
  [Infinity, 54],
];

/** NMRC's fares for the Aqua Line in rupees, by stations travelled. Each slab is [up to stations, fare]. */
const NMRC_SLABS: [number, number][] = [
  [1, 10],
  [2, 15],
  [6, 20],
  [9, 30],
  [16, 40],
  [Infinity, 50],
];
/** On Sundays and the three national holidays. */
const NMRC_HOLIDAY_SLABS: [number, number][] = [
  [2, 10],
  [6, 15],
  [9, 20],
  [16, 30],
  [Infinity, 40],
];
const NATIONAL_HOLIDAYS = ["01-26", "08-15", "10-02"];

/** A moment in time as a date whose UTC fields read as Delhi's clock. */
const inDelhi = (at: Date) => new Date(at.getTime() + 330 * 60_000);
/** Day of week in Delhi (0 = Sunday) for a moment in time. */
const istWeekday = (at: Date) => inDelhi(at).getUTCDay();

export function estimateFare(distanceM: number, at: Date): number {
  const km = distanceM / 1000;
  const slabs = istWeekday(at) === 0 ? SUNDAY_SLABS : WEEKDAY_SLABS;
  return slabs.find(([upTo]) => km <= upTo)![1];
}

/** What NMRC charges for a ride on its line. These are its published fares, not an estimate. */
export function nmrcFare(stations: number, at: Date): number {
  const holiday = istWeekday(at) === 0 || NATIONAL_HOLIDAYS.includes(inDelhi(at).toISOString().slice(5, 10));
  return (holiday ? NMRC_HOLIDAY_SLABS : NMRC_SLABS).find(([upTo]) => stations <= upTo)![1];
}
