import type { Line } from "./types";

/** A line's stations as a train passes them, with the station a loop comes back to at the end. */
export function runningOrder(line: Pick<Line, "stationIds" | "isLoop" | "loopsBackTo">): string[] {
  const back = line.isLoop ? line.stationIds[0] : line.loopsBackTo;
  return back ? [...line.stationIds, back] : line.stationIds;
}
