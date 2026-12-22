// Smooth track geometry. The dataset only has station points, so each line is
// drawn as a curve that passes exactly through its stations.
import { runningOrder } from "@/lib/metro/running-order";
import type { Line, Station } from "@/lib/metro/types";

export type Coord = [number, number];

/** Points drawn between two neighbouring stations. */
const STEPS = 10;

/** Centripetal Catmull-Rom: passes through p1 and p2 without loops or overshoot. */
function curveBetween(p0: Coord, p1: Coord, p2: Coord, p3: Coord): Coord[] {
  const knot = (t: number, a: Coord, b: Coord) => t + Math.max(1e-6, Math.hypot(b[0] - a[0], b[1] - a[1]) ** 0.5);
  const t0 = 0;
  const t1 = knot(t0, p0, p1);
  const t2 = knot(t1, p1, p2);
  const t3 = knot(t2, p2, p3);
  const mix = (a: Coord, b: Coord, ta: number, tb: number, t: number): Coord => {
    const k = (t - ta) / (tb - ta);
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  };
  const points: Coord[] = [p1];
  for (let i = 1; i < STEPS; i++) {
    const t = t1 + ((t2 - t1) * i) / STEPS;
    const a1 = mix(p0, p1, t0, t1, t);
    const a2 = mix(p1, p2, t1, t2, t);
    const a3 = mix(p2, p3, t2, t3, t);
    points.push(mix(mix(a1, a2, t0, t2, t), mix(a2, a3, t1, t3, t), t1, t2, t));
  }
  points.push(p2);
  return points;
}

/** A made-up neighbour beyond the end of a line, so its last section still has a direction. */
const beyond = (end: Coord, inner: Coord): Coord => [2 * end[0] - inner[0], 2 * end[1] - inner[1]];

export interface Tracks {
  /** The whole line, first station to last. */
  line: (lineId: string) => Coord[];
  /** The track through these stations, in travel order. */
  through: (lineId: string, stationIds: string[]) => Coord[];
}

const join = (sections: Coord[][]): Coord[] => sections.flatMap((s, i) => (i === 0 ? s : s.slice(1)));

export function buildTracks(lines: Line[], stationsById: Map<string, Station>): Tracks {
  const at = (id: string): Coord => {
    const { lng, lat } = stationsById.get(id)!.location;
    return [lng, lat];
  };
  const sections = new Map<string, Coord[]>();
  const whole = new Map<string, Coord[]>();

  for (const line of lines) {
    const ids = runningOrder(line);
    const pts = ids.map(at);
    // A loop's last section runs on into the stem it came from.
    const stem = line.loopsBackTo ? pts[ids.indexOf(line.loopsBackTo) - 1] : undefined;
    const own: Coord[][] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i]!;
      const b = pts[i + 1]!;
      const before = pts[i - 1] ?? (line.isLoop ? pts.at(-2)! : beyond(a, b));
      const after = pts[i + 2] ?? (line.isLoop ? pts[1]! : (stem ?? beyond(b, a)));
      const section = curveBetween(before, a, b, after);
      own.push(section);
      sections.set(`${line.id}|${ids[i]}|${ids[i + 1]}`, section);
      sections.set(`${line.id}|${ids[i + 1]}|${ids[i]}`, section.toReversed());
    }
    whole.set(line.id, join(own));
  }

  return {
    line: (lineId) => whole.get(lineId) ?? [],
    through: (lineId, stationIds) =>
      join(
        stationIds.slice(1).map((id, i) => {
          const from = stationIds[i]!;
          // A live planner can report one leg across a line and its branch; fall back to a straight section.
          return sections.get(`${lineId}|${from}|${id}`) ?? [at(from), at(id)];
        }),
      ),
  };
}

/** The first `fraction` (0–1) of a set of consecutive paths, measured along their length. */
export function partialPaths(paths: Coord[][], fraction: number): Coord[][] {
  if (fraction >= 1) return paths;
  const length = (a: Coord, b: Coord) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const total = paths.reduce((sum, p) => sum + p.slice(1).reduce((s, c, i) => s + length(p[i]!, c), 0), 0);
  let left = total * Math.max(0, fraction);
  return paths.map((path) => {
    if (left <= 0) return [];
    const drawn: Coord[] = [path[0]!];
    for (let i = 1; i < path.length && left > 0; i++) {
      const a = path[i - 1]!;
      const b = path[i]!;
      const d = length(a, b);
      const k = d === 0 ? 1 : Math.min(1, left / d);
      drawn.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
      left -= d;
    }
    return drawn;
  });
}
