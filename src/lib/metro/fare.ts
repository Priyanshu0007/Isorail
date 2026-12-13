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

/** Day of week in Delhi (0 = Sunday) for a moment in time. */
function istWeekday(at: Date): number {
  return new Date(at.getTime() + 330 * 60_000).getUTCDay();
}

export function estimateFare(distanceM: number, at: Date): number {
  const km = distanceM / 1000;
  const slabs = istWeekday(at) === 0 ? SUNDAY_SLABS : WEEKDAY_SLABS;
  return slabs.find(([upTo]) => km <= upTo)![1];
}
