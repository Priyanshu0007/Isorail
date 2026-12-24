// A trip laid out in seconds, and where a rider is in it. Pure, so the same sums serve the clock,
// the location and the station a rider says they are at.
import { haversineM } from "@/lib/metro/geo";
import { changeSeconds, journeyParts, type JourneyPart } from "@/lib/metro/journey-parts";
import { pointAlong, pathUpTo } from "@/lib/metro/schematic";
import type { Journey, LatLng, Station } from "@/lib/metro/types";

import type { Coord, Tracks } from "../track";

/** A train or walk of the trip. Seconds count from when the first one leaves. */
export interface PlannedPart {
  part: JourneyPart;
  startS: number;
  endS: number;
  /** When the rider is at each of its stations. */
  stopAtS: number[];
}

export interface TripPlan {
  parts: PlannedPart[];
  totalS: number;
}

/** How far a rider is: past station `stop` of a part, and `t` (0 to 1) of the way to the next. */
export interface TripSpot {
  part: number;
  stop: number;
  t: number;
}

/** A stop takes a train as long as this much track: braking, the doors, pulling away. */
const STOP_AS_TRACK_M = 500;

/** Only whole trains have a known time, so it is shared out over their stations by distance. */
export function planTrip(journey: Journey, stationsById: Map<string, Station>): TripPlan {
  const at = (id: string) => stationsById.get(id)!.location;
  const changeS = changeSeconds(journey);
  let clock = 0;
  const parts = journeyParts(journey).map((part, i, all): PlannedPart => {
    const before = all[i - 1];
    if (before && part.kind === "ride") {
      if (before.kind === "walk") clock += before.waitS;
      else if (!part.staysOn) clock += changeS;
    }
    const startS = clock;
    const gaps = part.stationIds.slice(1).map((id, j) => STOP_AS_TRACK_M + haversineM(at(part.stationIds[j]!), at(id)));
    const total = gaps.reduce((sum, m) => sum + m, 0);
    const stopAtS = [startS];
    for (const gap of gaps) stopAtS.push(stopAtS.at(-1)! + (part.durationS * gap) / total);
    clock = startS + part.durationS;
    return { part, startS, endS: clock, stopAtS };
  });
  return { parts, totalS: clock };
}

export function spotAt({ parts }: TripPlan, s: number): TripSpot {
  const found = parts.findIndex((p) => s < p.endS);
  const part = found < 0 ? parts.length - 1 : found;
  const { stopAtS } = parts[part]!;
  const last = stopAtS.length - 1;
  // Before the train leaves, during a change, the rider is at its first station.
  const stop = Math.max(0, stopAtS.findLastIndex((at) => at <= s));
  if (stop >= last) return { part, stop: last - 1, t: 1 };
  return { part, stop, t: Math.max(0, (s - stopAtS[stop]!) / (stopAtS[stop + 1]! - stopAtS[stop]!)) };
}

/** The parts from `i` that are one and the same train to the rider: it can carry on along another line. */
export function sameTrain({ parts }: TripPlan, i: number): PlannedPart[] {
  const staysOn = (p: PlannedPart | undefined) => p?.part.kind === "ride" && p.part.staysOn === true;
  let [first, last] = [i, i];
  while (staysOn(parts[first])) first--;
  while (staysOn(parts[last + 1])) last++;
  return parts.slice(first, last + 1);
}

export interface TimedStop {
  stationId: string;
  atS: number;
}

/** Every station of the parts, once, with when the rider gets there. */
export const stopsOf = (parts: PlannedPart[]): TimedStop[] =>
  parts.flatMap(({ part, stopAtS }, i) =>
    part.stationIds
      .map((stationId, j) => ({ stationId, atS: stopAtS[j]! }))
      .filter((s, j) => !(i > 0 && j === 0 && parts[i - 1]!.part.stationIds.at(-1) === s.stationId)),
  );

/** The track or walk between a part's stations `stop` and `stop + 1`. */
const section = (tracks: Tracks, { part }: PlannedPart, stop: number, stationsById: Map<string, Station>): Coord[] => {
  const ids = part.stationIds.slice(stop, stop + 2);
  if (part.kind === "ride") return tracks.through(part.lineId, ids);
  return ids.map((id) => {
    const { lng, lat } = stationsById.get(id)!.location;
    return [lng, lat];
  });
};

const spanOf = (points: Coord[]) => points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - points[i]![0], p[1] - points[i]![1]), 0);

/** The track already travelled, one path per part, on the street map. The last one ends at the rider. */
export function travelled(plan: TripPlan, spot: TripSpot, tracks: Tracks, stationsById: Map<string, Station>): Coord[][] {
  return plan.parts.slice(0, spot.part + 1).map((part, i) => {
    const whole = i < spot.part;
    const stops = whole ? part.part.stationIds.length - 1 : spot.stop + 1;
    return Array.from({ length: stops }, (_, stop) => {
      const path = section(tracks, part, stop, stationsById);
      return whole || stop < spot.stop ? path : pathUpTo(path, spanOf(path) * spot.t);
    }).flat();
  });
}

export function locationAt(plan: TripPlan, spot: TripSpot, tracks: Tracks, stationsById: Map<string, Station>): LatLng {
  const path = section(tracks, plan.parts[spot.part]!, spot.stop, stationsById);
  const [lng, lat] = pointAlong(path, spanOf(path) * spot.t);
  return { lat, lng };
}

/** A location this close to the drawn track is on it. The real one can bend away between two far stations. */
export const ON_TRACK_M = 400;
/** Within this of a station, a location can't tell waiting from leaving. */
const AT_STATION_M = 200;
const M_PER_DEG = 111_320;

export interface Match {
  /** Where in the trip the location puts the rider, or null when it is off the track. */
  s: number | null;
  /** How far the trip's nearest track or walk is. */
  awayM: number;
}

/** Where a rider was at their last location, and where the timetable would have them by now. */
export interface Before {
  s: number;
  nowS: number;
}

/**
 * Finds a location on the trip: on the nearest track or, of two that are about as near, the one
 * closest in time.
 */
export function matchLocation(plan: TripPlan, at: LatLng, before: Before, tracks: Tracks, stationsById: Map<string, Station>): Match {
  const squeeze = Math.cos((at.lat * Math.PI) / 180);
  /** Metres east and north of the rider. */
  const local = ([lng, lat]: Coord): Coord => [(lng - at.lng) * M_PER_DEG * squeeze, (lat - at.lat) * M_PER_DEG];

  let awayM = Infinity;
  let best: { s: number; cost: number } | null = null;
  for (const planned of plan.parts) {
    for (let stop = 0; stop < planned.stopAtS.length - 1; stop++) {
      const [from, to] = [planned.stopAtS[stop]!, planned.stopAtS[stop + 1]!];
      const path = section(tracks, planned, stop, stationsById).map(local);
      const span = spanOf(path) || 1;
      let done = 0;
      for (let i = 1; i < path.length; i++) {
        const [[ax, ay], [bx, by]] = [path[i - 1]!, path[i]!];
        const [dx, dy] = [bx - ax, by - ay];
        const length = Math.hypot(dx, dy);
        const t = length === 0 ? 0 : Math.min(1, Math.max(0, -(ax * dx + ay * dy) / (length * length)));
        const away = Math.hypot(ax + dx * t, ay + dy * t);
        awayM = Math.min(awayM, away);
        if (away < ON_TRACK_M) {
          const s = from + ((to - from) * (done + length * t)) / span;
          // A second out counts as much as a metre off the track.
          const cost = away + Math.abs(s - before.nowS);
          if (!best || cost < best.cost) best = { s, cost };
        }
        done += length;
      }
    }
  }
  return { awayM, s: best && holdAtStations(plan, at, best.s, before, stationsById) };
}

/** At a change or the destination a location stays put while time goes by, so there the clock decides. */
function holdAtStations({ parts, totalS }: TripPlan, at: LatLng, s: number, before: Before, stationsById: Map<string, Station>): number {
  const near = (id: string) => haversineM(at, stationsById.get(id)!.location) < AT_STATION_M;
  for (const [i, next] of parts.entries()) {
    const previous = parts[i - 1];
    if (!previous || next.startS === previous.endS) continue;
    const around = s >= previous.endS - 60 && s <= next.startS + 60;
    if (!around || !near(next.part.stationIds[0]!)) continue;
    // The next train leaves when they say they are on it or are seen leaving, not when it is due.
    if (before.s >= next.startS) return Math.max(next.startS, s);
    return Math.min(next.startS - 1, Math.max(previous.endS - 15, before.nowS));
  }
  if (s > totalS - 60 && near(parts.at(-1)!.part.stationIds.at(-1)!)) return Math.min(totalS, Math.max(s, before.nowS));
  return s;
}

/** What the rider is doing. `change` is the wait for the next train, also after a walk. */
export type Phase = "approach" | "board" | "ride" | "change" | "walk" | "arrived";

export interface Moment {
  phase: Phase;
  /** Seconds into the trip. */
  s: number;
  spot: TripSpot;
  /** The train or walk the rider is on, or takes next. */
  part: PlannedPart;
  /** What came before it, and what follows once they leave it. */
  before: PlannedPart | undefined;
  then: PlannedPart | undefined;
  /** Its stations. The last is where the rider gets off. */
  stops: TimedStop[];
  /** The next one of them. */
  next: number;
  /** Seconds and stops to the destination. */
  leftS: number;
  stopsLeft: number;
}

/** What is going on `s` seconds into the trip; null before the first train. */
export function momentAt(plan: TripPlan, s: number | null): Moment {
  const at = s ?? 0;
  const spot = spotAt(plan, at);
  const part = plan.parts[spot.part]!;
  const train = sameTrain(plan, spot.part);
  const stops = stopsOf(train);
  const next = stops.findIndex((stop) => stop.atS > at);
  const phase =
    s === null ? "board" : at >= plan.totalS ? "arrived" : part.part.kind === "walk" ? "walk" : at < part.startS ? "change" : "ride";
  return {
    phase,
    s: at,
    spot,
    part,
    before: plan.parts[plan.parts.indexOf(train[0]!) - 1],
    then: plan.parts[plan.parts.indexOf(train.at(-1)!) + 1],
    stops,
    next: next < 0 ? stops.length - 1 : Math.max(1, next),
    leftS: plan.totalS - at,
    stopsLeft: plan.parts.reduce(
      (n, p) => n + (p.part.kind === "ride" ? p.stopAtS.slice(1).filter((stopS) => stopS > at).length : 0),
      0,
    ),
  };
}
