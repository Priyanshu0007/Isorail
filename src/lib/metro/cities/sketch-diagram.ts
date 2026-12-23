import { runningOrder } from "../running-order";
import type { Diagram, NetworkMap, Pt, Stop } from "../types";

/** Units between neighbouring stations, as in a diagram drawn by hand. */
const GAP = 2;
/** How far a bend may be from the real track before the line needs another one, in units. */
const BEND_TOLERANCE = 2.2;
/** Lines that don't meet stay this far apart, so there's room for names. */
const CLEARANCE = 2.5;
/** A diagram wider or taller than this opens zoomed in on a phone. */
const FITS_PHONE = 34;
const PHONE_AREA = { width: 15, height: 18 };

/** Two neighbouring nodes. `length` is what it takes to space its stations well. */
interface Edge {
  a: number;
  b: number;
  length: number;
  /** The real direction, in eighths of a turn. */
  heading: number;
}

/** A line's stations between two that have a place of their own, and the nodes it runs through. */
interface Stretch {
  from: string;
  to: string;
  nodes: number[];
}

const dist = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const headingOf = (a: Pt, b: Pt) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 4) / Math.PI;
/** Between two headings, 0 to 4 eighths of a turn. */
const turn = (a: number, b: number) => {
  const d = Math.abs(a - b) % 8;
  return d > 4 ? 8 - d : d;
};

function distanceToSegment(p: Pt, a: Pt, b: Pt): number {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return dist(p, [a[0] + t * dx, a[1] + t * dy]);
}

const side = (a: Pt, b: Pt, p: Pt) => Math.sign((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));
const cross = (a: Pt, b: Pt, c: Pt, d: Pt) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;

/** The points a path can't lose without straying from its course (Douglas–Peucker). */
function corners(path: Pt[], from = 0, to = path.length - 1): number[] {
  let furthest = 0;
  let at = -1;
  for (let i = from + 1; i < to; i++) {
    const d = distanceToSegment(path[i]!, path[from]!, path[to]!);
    if (d > furthest) [furthest, at] = [d, i];
  }
  return furthest > BEND_TOLERANCE ? [...corners(path, from, at), at, ...corners(path, at, to)] : [];
}

/**
 * A diagram for a city without one of its own, on horizontals, verticals and 45° diagonals. It starts
 * from where the ends, interchanges and corners really are, then moves them about a grid for as long
 * as that makes the lines straighter, their stations more even or the map truer.
 */
export function sketchDiagram({ lines, stations, walks, bounds }: NetworkMap): Diagram {
  const squeeze = Math.cos((((bounds.minLat + bounds.maxLat) / 2) * Math.PI) / 180);
  const inDegrees = new Map(
    stations.map((s): [string, Pt] => [s.id, [(s.location.lng - bounds.minLng) * squeeze, bounds.maxLat - s.location.lat]]),
  );
  const orders = lines.map((line) => runningOrder(line));
  const gaps = orders
    .flatMap((order) => order.slice(1).map((id, i) => dist(inDegrees.get(order[i]!)!, inDegrees.get(id)!)))
    .sort((a, b) => a - b);
  const scale = GAP / gaps[Math.floor(gaps.length / 2)]!;
  const real = new Map([...inDegrees].map(([id, [x, y]]): [string, Pt] => [id, [x * scale, y * scale]]));

  // Ends, interchanges and walks get a node, as does every corner in between.
  const served = new Map<string, number>();
  for (const id of orders.flatMap((order) => [...new Set(order)])) served.set(id, (served.get(id) ?? 0) + 1);
  const fixed = new Set([
    ...orders.flatMap((order) => [order[0]!, order.at(-1)!]),
    ...[...served].filter(([, count]) => count > 1).map(([id]) => id),
    ...walks.flatMap((w) => [w.fromStationId, w.toStationId]),
  ]);
  const at: Pt[] = [];
  const nodeOf = new Map<string, number>();
  const node = (id: string) => {
    if (!nodeOf.has(id)) nodeOf.set(id, at.push(real.get(id)!) - 1);
    return nodeOf.get(id)!;
  };
  const edges: Edge[] = [];
  const connect = (a: number, b: number, length: number) =>
    edges.push({ a, b, length, heading: headingOf(at[a]!, at[b]!) });

  const drawn = new Map<string, number[]>();
  const stretches = orders.map((order) => {
    const stops = order.flatMap((id, i) => (fixed.has(id) ? [i] : []));
    return stops.slice(1).map((end, i): Stretch => {
      const ids = order.slice(stops[i], end + 1);
      const path = ids.map((id) => real.get(id)!);
      // Two lines on one track share their corners.
      const known = drawn.get(ids.join()) ?? drawn.get(ids.toReversed().join())?.toReversed();
      if (known) return { from: ids[0]!, to: ids.at(-1)!, nodes: known };
      const bends = corners(path);
      const nodes = [node(ids[0]!), ...bends.map((c) => at.push(path[c]!) - 1), node(ids.at(-1)!)];
      const cuts = [0, ...bends, ids.length - 1];
      nodes.slice(1).forEach((b, k) => {
        const evenly = (cuts[k + 1]! - cuts[k]!) * GAP;
        connect(nodes[k]!, b, Math.max(evenly * 0.8, Math.min(evenly * 1.4, dist(at[nodes[k]!]!, at[b]!))));
      });
      drawn.set(ids.join(), nodes);
      return { from: ids[0]!, to: ids.at(-1)!, nodes };
    });
  });
  for (const w of walks) connect(node(w.fromStationId), node(w.toStationId), GAP / 2);

  const placed = settle(at, edges, stretches.map((line) => line.flatMap((s, i) => (i === 0 ? s.nodes : s.nodes.slice(1)))));
  const layout = stretches.map((line) =>
    line.flatMap(({ from, to, nodes }, i): (Pt | Stop)[] => {
      const points = nodes.flatMap((n, k): Pt[] => (k === 0 ? [placed[n]!] : [...elbow(placed[nodes[k - 1]!]!, placed[n]!), placed[n]!]));
      const start: Stop[] = i === 0 ? [[from, ...points[0]!]] : [];
      return [...start, ...points.slice(1, -1), [to, ...points.at(-1)!]];
    }),
  );
  return {
    lines: Object.fromEntries(lines.map((line, i) => [line.id, layout[i]!])),
    opensOn: phoneArea(placed, [...served].filter(([, count]) => count > 1).map(([id]) => placed[nodeOf.get(id)!]!)),
  };
}

/** The bend that joins two points with one straight and one diagonal, if they need one. */
function elbow([ax, ay]: Pt, [bx, by]: Pt): Pt[] {
  const [dx, dy] = [bx - ax, by - ay];
  const diagonal = Math.min(Math.abs(dx), Math.abs(dy));
  if (diagonal === 0 || Math.abs(dx) === Math.abs(dy)) return [];
  return [[bx - Math.sign(dx) * diagonal, by - Math.sign(dy) * diagonal]];
}

/** Which way a line goes from the first of two points. */
const leaving = ([from, to]: [Pt, Pt], [bend]: Pt[]) => headingOf(from, bend ?? to);

/** Moves the nodes to grid points, then keeps the moves that cost less until none does. */
function settle(real: Pt[], edges: Edge[], runs: number[][]): Pt[] {
  const at = real.map(([x, y]): Pt => [Math.round(x), Math.round(y)]);
  const cost = () => {
    let sum = 0;
    at.forEach((p, i) => (sum += 0.03 * dist(p, real[i]!) ** 2));
    edges.forEach((e, i) => {
      const [a, b] = [at[e.a]!, at[e.b]!];
      const length = dist(a, b);
      if (length < 1) sum += 100;
      if (elbow(a, b).length > 0) sum += 12;
      sum += 14 * (length / e.length - 1) ** 2 + 1.5 * turn(headingOf(a, b), e.heading) ** 2;
      for (const f of edges.slice(i + 1)) {
        const [c, d] = [at[f.a]!, at[f.b]!];
        const shared = [e.a, e.b].find((n) => n === f.a || n === f.b);
        if (shared !== undefined) {
          // Two lines leaving a station the same way would hide each other.
          const apart = turn(leaving(shared === e.a ? [a, b] : [b, a], elbow(a, b)), leaving(shared === f.a ? [c, d] : [d, c], elbow(c, d)));
          if (apart < 1) sum += 80 * (1 - apart);
          continue;
        }
        const near = Math.min(distanceToSegment(a, c, d), distanceToSegment(b, c, d), distanceToSegment(c, a, b), distanceToSegment(d, a, b));
        if (cross(a, b, c, d)) sum += 60;
        else if (near < CLEARANCE) sum += 10 * (CLEARANCE - near);
      }
    });
    for (const run of runs) {
      for (let i = 2; i < run.length; i++) {
        const [a, b, c] = [at[run[i - 2]!]!, at[run[i - 1]!]!, at[run[i]!]!];
        const bend = turn(headingOf(a, b), headingOf(b, c));
        // A line that doubles back looks like two lines.
        sum += 2 * bend ** 1.7 + (bend > 2 ? 40 : 0);
      }
    }
    return sum;
  };

  const groups = [...at.map((_, i) => [i]), ...edges.flatMap((e) => sidesOf(e, edges, at.length))];
  let best = cost();
  for (let improved = true; improved; ) {
    improved = false;
    for (const group of groups) {
      const from = group.map((n) => at[n]!);
      let to = from;
      // One node may have to go some way to line up with the next; a whole side only needs nudging.
      const reach = group.length === 1 ? 8 : 3;
      for (let dx = -reach; dx <= reach; dx++) {
        for (let dy = -reach; dy <= reach; dy++) {
          const moved = from.map(([x, y]): Pt => [x + dx, y + dy]);
          group.forEach((n, i) => (at[n] = moved[i]!));
          const next = cost();
          if (next < best - 1e-6) [best, to, improved] = [next, moved, true];
        }
      }
      group.forEach((n, i) => (at[n] = to[i]!));
    }
  }
  return at;
}

/** The nodes on the far side of an edge, to move together, if cutting it splits the network. */
function sidesOf(edge: Edge, edges: Edge[], count: number): number[][] {
  const reached = new Set([edge.b]);
  for (const n of reached) {
    for (const e of edges) {
      if (e === edge) continue;
      if (e.a === n) reached.add(e.b);
      if (e.b === n) reached.add(e.a);
    }
  }
  if (reached.has(edge.a) || reached.size === 1 || reached.size === count - 1) return [];
  return [[...reached]];
}

/** Around the most central interchange, where the whole network would be too small to read. */
function phoneArea(nodes: Pt[], interchanges: Pt[]): Diagram["opensOn"] {
  const [xs, ys] = [nodes.map((p) => p[0]), nodes.map((p) => p[1])];
  const fits = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) <= FITS_PHONE;
  if (fits || interchanges.length === 0) return undefined;
  const middle: Pt = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  const away = (p: Pt) => [...interchanges, middle].reduce((sum, q) => sum + dist(p, q), 0);
  const [x, y] = interchanges.reduce((a, b) => (away(b) < away(a) ? b : a));
  const { width, height } = PHONE_AREA;
  return { x1: x - width / 2, x2: x + width / 2, y1: y - height / 2, y2: y + height / 2 };
}
