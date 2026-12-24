// Places station names around the diagram: most important first, on whichever side
// covers the least track, and never over another name.
import { shortName } from "../format";
import type { Pt, Schematic, SchematicLeg } from "./schematic";

export interface View {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface LabelRequest {
  id: string;
  name: string;
  /** Lower goes first. 0–1 are the trip's own stations and are always shown. */
  rank: number;
  /** Worth naming even where the name has to cross a line. */
  insist?: boolean;
}

export interface Label {
  id: string;
  lines: string[];
  x: number;
  /** Baseline of the first line. */
  y: number;
  anchor: "start" | "middle" | "end";
  rank: number;
}

export interface Box {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

const SIDES: { dx: -1 | 0 | 1; dy: -1 | 0 | 1; cost: number }[] = [
  { dx: 1, dy: 0, cost: 0 },
  { dx: -1, dy: 0, cost: 0.2 },
  { dx: 0, dy: -1, cost: 0.3 },
  { dx: 0, dy: 1, cost: 0.3 },
  { dx: 1, dy: 1, cost: 0.5 },
  { dx: 1, dy: -1, cost: 0.5 },
  { dx: -1, dy: 1, cost: 0.6 },
  { dx: -1, dy: -1, cost: 0.6 },
];

/** The ways a name can be set: on one line, or broken into the two most even halves. */
export function nameLines(name: string): string[][] {
  const words = shortName(name).split(" ");
  const whole = words.join(" ");
  if (words.length === 1) return [[whole]];
  let best: string[] | null = null;
  let longest = Infinity;
  for (let i = 1; i < words.length; i++) {
    // Don't leave a dash dangling at the start or end of a line.
    if (words[i] === "-" || words[i - 1] === "-") continue;
    const pair = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
    const width = Math.max(pair[0]!.length, pair[1]!.length);
    if (width < longest) {
      longest = width;
      best = pair;
    }
  }
  if (!best) return [[whole]];
  if (whole.length <= 12) return [[whole], best];
  return whole.length <= 18 ? [best, [whole]] : [best];
}

export const overlaps = (a: Box, b: Box) => a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;

/** Covering the chosen trip is this much worse than covering a faded line. */
const TRIP_WEIGHT = 4;

/**
 * `size` is the type size and `clear` the gap from a station's centre, both in diagram units.
 * `measure` gives a text's width in ems, in the bolder face for the trip's own stations.
 */
export function placeLabels(
  schematic: Schematic,
  trip: SchematicLeg[],
  requests: LabelRequest[],
  view: View,
  size: number,
  clear: number,
  measure: (text: string, strong: boolean) => number,
  /** Areas already spoken for, such as line badges. */
  blocked: Box[] = [],
): Label[] {
  // Track as points no further apart than a character, so a box can count what it covers.
  const track: { p: Pt; weight: number }[] = [];
  const paths = [
    ...[...schematic.lines, ...schematic.walks].map((l) => ({ points: l.points, weight: 1 })),
    ...trip.map((l) => ({ points: l.points, weight: TRIP_WEIGHT })),
  ];
  for (const { points, weight } of paths) {
    for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1]!;
      const [bx, by] = points[i]!;
      const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (size * 0.5)));
      for (let s = 0; s < steps; s++) {
        const p: Pt = [ax + ((bx - ax) * s) / steps, ay + ((by - ay) * s) / steps];
        if (p[0] > view.x && p[0] < view.x + view.w && p[1] > view.y && p[1] < view.y + view.h) track.push({ p, weight });
      }
    }
  }

  const taken: Box[] = [...blocked];
  const placed: Label[] = [];
  const leading = size * 1.14;

  for (const { id, name, rank, insist } of [...requests].sort((a, b) => a.rank - b.rank)) {
    const station = schematic.stations.get(id);
    if (!station) continue;
    const xs = station.at.map((p) => p[0]);
    const ys = station.at.map((p) => p[1]);
    const [cx, cy] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
    if (cx < view.x || cx > view.x + view.w || cy < view.y || cy > view.y + view.h) continue;

    // Only the track a name here could reach, so the whole network stays quick to place.
    const widest = measure(name, rank <= 1) * size + clear * 2 + (Math.max(...xs) - Math.min(...xs));
    const nearby = track.filter(({ p }) => Math.abs(p[0] - cx) < widest && Math.abs(p[1] - cy) < clear * 2 + leading * 2.5);

    let best: { score: number; box: Box; dx: -1 | 0 | 1; lines: string[] } | null = null;

    const options = nameLines(name).flatMap((lines, i) => SIDES.map((side) => ({ ...side, lines, cost: side.cost + i * 0.4 })));
    for (const { dx, dy, cost, lines } of options) {
      const width = Math.max(...lines.map((l) => measure(l, rank <= 1))) * size;
      const height = lines.length * leading;
      const reach = dx !== 0 && dy !== 0 ? clear * 0.85 : clear;
      const x1 = dx === 0 ? cx - width / 2 : dx > 0 ? cx + reach : cx - reach - width;
      const y1 = dy === 0 ? cy - height / 2 : dy > 0 ? cy + reach * 0.85 : cy - reach * 0.85 - height;
      const box: Box = { x1, y1, x2: x1 + width, y2: y1 + height };
      const outside = x1 < view.x || box.x2 > view.x + view.w || y1 < view.y || box.y2 > view.y + view.h;
      const near = size * 0.2;
      const covered = nearby.reduce(
        (sum, { p: [x, y], weight }) =>
          x > box.x1 - near && x < box.x2 + near && y > box.y1 - near * 0.4 && y < box.y2 + near * 0.4
            ? sum + weight
            : sum,
        0,
      );
      const clashes = taken.filter((t) => overlaps(t, box)).length;
      const score = cost + covered + clashes * 40 + (outside ? 25 : 0);
      if (!best || score < best.score) best = { score, box, dx, lines };
    }
    // The trip's own stations are named even in a tight spot; the rest only where they fit cleanly.
    if (!best || best.score > (rank <= 1 ? 200 : insist ? 5 : 1.7)) continue;

    const { box, dx, lines } = best;
    taken.push({ x1: box.x1 - size * 0.4, y1: box.y1 - size * 0.2, x2: box.x2 + size * 0.4, y2: box.y2 + size * 0.2 });
    placed.push({
      id,
      lines,
      rank,
      x: dx === 0 ? cx : dx > 0 ? box.x1 : box.x2,
      y: box.y1 + size * 0.86,
      anchor: dx === 0 ? "middle" : dx > 0 ? "start" : "end",
    });
    // Later names also keep off this station's marker.
    taken.push({ x1: cx - clear * 0.6, y1: cy - clear * 0.6, x2: cx + clear * 0.6, y2: cy + clear * 0.6 });
  }
  return placed;
}
