// The network as a diagram. A city's `Diagram` places its interchanges, ends and bends; every other
// station is spaced evenly along its line, so the diagram always holds the whole network.
import { runningOrder } from "@/lib/metro/running-order";
import { journeyParts } from "@/lib/metro/journey-parts";
import type { Diagram, Journey, Line, Pt, Stop, WalkLink } from "@/lib/metro/types";

export type { Pt };

const BEND = 0.9;

export interface SchematicLine {
  id: string;
  color: string;
  points: Pt[];
  /** Where each station falls in `points`; the first time, for one a loop comes back to. */
  indexOf: Map<string, number>;
  /** The last station of a loop and the one it comes back to, at the end of `points`. */
  closes?: { from: string; to: string };
}

export interface SchematicStation {
  id: string;
  /** Two points where parallel lines share the station, otherwise one. */
  at: Pt[];
  interchange: boolean;
  terminus: boolean;
}

/** Two stations with a walk between them. */
export interface SchematicWalk {
  stationIds: [string, string];
  points: Pt[];
}

export interface Schematic {
  lines: SchematicLine[];
  stations: Map<string, SchematicStation>;
  walks: SchematicWalk[];
  water: Diagram["water"];
}

export interface SchematicSource {
  lines: Pick<Line, "id" | "color" | "stationIds" | "isLoop" | "loopsBackTo">[];
  walks: Pick<WalkLink, "fromStationId" | "toStationId">[];
  diagram: Diagram;
}

const dist = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const isStop = (p: Pt | Stop): p is Stop => p.length === 3;

/** Splits the layout at its placed stations and rounds the bends in between. */
function roundedStretches(layout: (Pt | Stop)[]): { from: string; to: string; points: Pt[] }[] {
  const at = layout.map((p): Pt => (isStop(p) ? [p[1], p[2]] : p));
  const stretches: { from: string; to: string; points: Pt[] }[] = [];
  let from = layout[0]![0] as string;
  let points: Pt[] = [at[0]!];
  for (let i = 1; i < layout.length; i++) {
    const node = layout[i]!;
    const here = at[i]!;
    if (isStop(node)) {
      points.push(here);
      stretches.push({ from, to: node[0], points });
      from = node[0];
      points = [here];
      continue;
    }
    const before = at[i - 1]!;
    const after = at[i + 1]!;
    const r = Math.min(BEND, dist(before, here) / 2, dist(here, after) / 2);
    const start = lerp(here, before, r / dist(before, here));
    const end = lerp(here, after, r / dist(here, after));
    for (let s = 0; s <= 6; s++) points.push(lerp(lerp(start, here, s / 6), lerp(here, end, s / 6), s / 6));
  }
  return stretches;
}

export function buildSchematic({ lines, walks, diagram }: SchematicSource): Schematic {
  const drawn: SchematicLine[] = [];
  const stations = new Map<string, SchematicStation>();
  const linesAt = new Map<string, number>();

  for (const line of lines) {
    const layout = diagram.lines[line.id];
    if (!layout) throw new Error(`The diagram has no layout for line "${line.id}"`);
    const points: Pt[] = [];
    const indexOf = new Map<string, number>();
    const mark = (id: string, p: Pt) => {
      points.push(p);
      if (!indexOf.has(id)) indexOf.set(id, points.length - 1);
    };
    const order = runningOrder(line);

    for (const { from, to, points: path } of roundedStretches(layout)) {
      const a = order.indexOf(from);
      const b = order.indexOf(to, a + 1);
      if (a < 0 || b < 0) throw new Error(`The diagram's ${line.id} line places ${from} and ${to} out of order`);
      if (!indexOf.has(from)) mark(from, path[0]!);

      const between = order.slice(a + 1, b);
      const total = path.slice(1).reduce((sum, p, i) => sum + dist(path[i]!, p), 0);
      let walked = 0;
      let next = 0;
      for (let i = 1; i < path.length; i++) {
        const p = path[i - 1]!;
        const q = path[i]!;
        const d = dist(p, q);
        while (next < between.length) {
          const target = (total * (next + 1)) / (between.length + 1);
          if (target > walked + d) break;
          mark(between[next]!, lerp(p, q, d === 0 ? 0 : (target - walked) / d));
          next++;
        }
        walked += d;
        if (i < path.length - 1) points.push(q);
      }
      mark(to, path.at(-1)!);
    }

    const missing = line.stationIds.filter((id) => !indexOf.has(id));
    if (missing.length > 0) throw new Error(`The diagram's ${line.id} line is missing ${missing.join(", ")}`);
    const loops = order.length > line.stationIds.length;
    const closes = loops ? { from: order.at(-2)!, to: order.at(-1)! } : undefined;
    drawn.push({ id: line.id, color: line.color, points, indexOf, closes });

    for (const [id, index] of indexOf) {
      const p = points[index]!;
      const station = stations.get(id) ?? { id, at: [], interchange: false, terminus: false };
      if (!station.at.some((q) => dist(p, q) < 0.01)) station.at.push(p);
      linesAt.set(id, (linesAt.get(id) ?? 0) + 1);
      station.interchange = linesAt.get(id)! > 1;
      station.terminus ||= id === line.stationIds[0] || id === line.stationIds.at(-1);
      stations.set(id, station);
    }
  }
  const walked = walks.map(({ fromStationId, toStationId }): SchematicWalk => {
    const ends = [stations.get(fromStationId)!, stations.get(toStationId)!];
    for (const station of ends) station.interchange = true;
    return { stationIds: [fromStationId, toStationId], points: ends.map((s) => s.at[0]!) };
  });
  return { lines: drawn, stations, walks: walked, water: diagram.water };
}

/** One train or walk of a trip. */
export interface SchematicLeg {
  /** Null for a walk. */
  lineId: string | null;
  stationIds: string[];
  color: string;
  points: Pt[];
  /** How far along `points` each of its stations is. */
  stopAt: number[];
  length: number;
}

const lengthOf = (points: Pt[]) => points.slice(1).reduce((sum, p, i) => sum + dist(points[i]!, p), 0);

/** The first `distance` of a path, or all of it when it is shorter. */
export function pathUpTo(points: Pt[], distance: number): Pt[] {
  let left = Math.max(0, distance);
  const passed: Pt[] = [points[0]!];
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1]!, points[i]!];
    const length = dist(a, b);
    if (left <= length && length > 0) return [...passed, lerp(a, b, left / length)];
    passed.push(b);
    left -= length;
  }
  return passed;
}

/** The point some way along a path, held at its ends. */
export const pointAlong = (points: Pt[], distance: number): Pt => pathUpTo(points, distance).at(-1)!;

/** The track between two stations of a line, in travel order, or null if it isn't on the line. */
function trackBetween(line: SchematicLine, a: string, b: string): Pt[] | null {
  const from = line.indexOf.get(a);
  const to =
    line.closes?.from === a && line.closes.to === b ? line.points.length - 1 : line.indexOf.get(b);
  if (from === undefined || to === undefined) return null;
  return from <= to ? line.points.slice(from, to + 1) : line.points.slice(to, from + 1).toReversed();
}

/** The chosen trip as paths in travel order. */
export function schematicLegs(schematic: Schematic, journey: Journey): SchematicLeg[] {
  return journeyParts(journey).map((leg) => {
    const line = leg.kind === "ride" ? schematic.lines.find((l) => l.id === leg.lineId) : undefined;
    // Station by station, since a trip round a loop can't be read off its two ends.
    const sections = leg.stationIds
      .slice(1)
      .map((id, i) => (line ? trackBetween(line, leg.stationIds[i]!, id) : null));
    const tracked = sections.every((s) => s !== null)
      ? sections
      : // A walk has no track, and a live planner can report one leg across a line and its branch: join the stations.
        leg.stationIds.slice(1).map((id, i) => [leg.stationIds[i]!, id].map((s) => schematic.stations.get(s)!.at[0]!));
    const points = tracked.flatMap((s, i) => (i === 0 ? s : s.slice(1)));
    const stopAt = tracked.reduce((at, s) => [...at, at.at(-1)! + lengthOf(s)], [0]);
    const lineId = leg.kind === "ride" ? leg.lineId : null;
    return { lineId, stationIds: leg.stationIds, color: line?.color ?? "currentColor", points, stopAt, length: stopAt.at(-1)! };
  });
}

export const pathOf = (points: Pt[]) =>
  points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${+x.toFixed(3)} ${+y.toFixed(3)}`).join("");
