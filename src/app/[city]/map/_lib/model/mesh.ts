// The model's shapes, built once on the CPU: strips of track, station posts and train cars.
import type { Pt } from "@/lib/metro/schematic";

export interface Mesh {
  vertices: Float32Array<ArrayBuffer>;
  indices: Uint32Array<ArrayBuffer>;
}

/** Track is this wide and this thick where the camera's `girth` is 1, in diagram units. */
export const TRACK_WIDTH = 0.42;
export const TRACK_THICKNESS = 0.13;

/** Points on a cross-section with their outward normals, going round once. */
type Section = { x: number; y: number; nx: number; ny: number }[];

function roundedSection(width: number, height: number, radius: number): Section {
  const [w, h] = [width / 2 - radius, height / 2 - radius];
  const corners = [[w, h, 0], [-w, h, 90], [-w, -h, 180], [w, -h, 270]] as const;
  return corners.flatMap(([cx, cy, from]) =>
    [0, 22.5, 45, 67.5, 90].map((step) => {
      const a = ((from + step) * Math.PI) / 180;
      const [nx, ny] = [Math.cos(a), Math.sin(a)];
      return { x: cx + nx * radius, y: cy + ny * radius, nx, ny };
    }),
  );
}

/** Cuts a path into steps short enough to bend, and to be drawn on bit by bit. */
function finePath(path: Pt[], step = 0.16): Pt[] {
  const fine: Pt[] = [path[0]!];
  for (const [x, y] of path.slice(1)) {
    const [px, py] = fine.at(-1)!;
    const length = Math.hypot(x - px, y - py);
    if (length < 1e-4) continue;
    const parts = Math.ceil(length / step);
    for (let i = 1; i <= parts; i++) fine.push([px + ((x - px) * i) / parts, py + ((y - py) * i) / parts]);
  }
  return fine;
}

const VERTEX_FLOATS = 12;

/** Runs a cross-section along each path and rounds off the ends. Matches `TrackVertex`. */
function sweep(paths: { slot: number; points: Pt[] }[], section: Section, cap: number): Mesh {
  const vertices: number[] = [];
  const indices: number[] = [];
  for (const { slot, points } of paths) {
    const path = finePath(points);
    if (path.length < 2) continue;
    const capSteps = [0, 0.25, 0.5, 0.75].map((t) => (t * Math.PI) / 2);
    const rings: { at: Pt; dir: Pt; along: number; turn: number; end: -1 | 0 | 1 }[] = [];
    let along = 0;
    path.forEach((at, i) => {
      const before = path[Math.max(0, i - 1)]!;
      const after = path[Math.min(path.length - 1, i + 1)]!;
      const length = Math.hypot(after[0] - before[0], after[1] - before[1]) || 1;
      const dir: Pt = [(after[0] - before[0]) / length, (after[1] - before[1]) / length];
      if (i > 0) along += Math.hypot(at[0] - before[0], at[1] - before[1]);
      if (i === 0) for (const turn of capSteps) rings.push({ at, dir, along, turn, end: -1 });
      rings.push({ at, dir, along, turn: Math.PI / 2, end: 0 });
      if (i === path.length - 1) for (const turn of capSteps.toReversed()) rings.push({ at, dir, along, turn, end: 1 });
    });

    const first = vertices.length / VERTEX_FLOATS;
    for (const { at, dir, along: distance, turn, end } of rings) {
      const [width, reach] = [Math.sin(turn), Math.cos(turn) * end];
      for (const p of section) {
        // Sideways is the direction of travel turned a quarter; caps lean the normal outward.
        const side = p.nx * width;
        const out = Math.abs(p.nx) * reach;
        vertices.push(
          at[0], at[1], distance, slot,
          -dir[1] * p.x * width + dir[0] * cap * reach, p.y, dir[0] * p.x * width + dir[1] * cap * reach, 0,
          -dir[1] * side + dir[0] * out, p.ny, dir[0] * side + dir[1] * out, 0,
        );
      }
    }
    const n = section.length;
    for (let r = 0; r < rings.length - 1; r++) {
      for (let i = 0; i < n; i++) {
        const [a, b] = [first + r * n + i, first + r * n + ((i + 1) % n)];
        indices.push(a, b, a + n, b, b + n, a + n);
      }
    }
  }
  return { vertices: new Float32Array(vertices), indices: new Uint32Array(indices) };
}

/** A path as a row of dots, evenly spaced between its ends. */
function dotted(points: Pt[], spacing: number): Pt[][] {
  const [[ax, ay], [bx, by]] = [points[0]!, points.at(-1)!];
  const count = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / spacing));
  const at = (t: number): Pt => [ax + (bx - ax) * t, ay + (by - ay) * t];
  // Each dot is a very short piece of track, all rounded end.
  return Array.from({ length: count }, (_, i) => [at((i + 0.49) / count), at((i + 0.51) / count)]);
}

const WALK_WIDTH = TRACK_WIDTH * 0.42;

/** Track, and walks between stations as thinner rows of dots. */
export function trackMesh(paths: { slot: number; points: Pt[]; walk?: boolean }[]): Mesh {
  const track = sweep(paths.filter((p) => !p.walk), roundedSection(TRACK_WIDTH, TRACK_THICKNESS, 0.05), TRACK_WIDTH / 2);
  const dots = paths.filter((p) => p.walk).flatMap(({ slot, points }) => dotted(points, 0.3).map((dot) => ({ slot, points: dot })));
  const walks = sweep(dots, roundedSection(WALK_WIDTH, TRACK_THICKNESS, 0.05), WALK_WIDTH / 2);
  const vertices = new Float32Array(track.vertices.length + walks.vertices.length);
  vertices.set(track.vertices);
  vertices.set(walks.vertices, track.vertices.length);
  const indices = new Uint32Array(track.indices.length + walks.indices.length);
  indices.set(track.indices);
  indices.set(walks.indices.map((i) => i + track.vertices.length / VERTEX_FLOATS), track.indices.length);
  return { vertices, indices };
}

export const CAR_LENGTH = 0.92;
/** One train car, lying along x around the origin. */
export const carMesh = () =>
  sweep([{ slot: 0, points: [[-CAR_LENGTH / 2 + 0.1, 0], [CAR_LENGTH / 2 - 0.1, 0]] }], roundedSection(0.3, 0.32, 0.075), 0.1);

/**
 * A round post of radius 1 with a softened rim: `[x, z, radius, end, drop, sideways normal, upward
 * normal, 0]` per vertex, where `end` is 0 at its foot and 1 at its top. Matches `PostVertex`.
 */
export function postMesh(): Mesh {
  const sides = 40;
  const rim = 0.16;
  const profile = [
    [1, 0, 0, 1, 0],
    ...[0, 22.5, 45, 67.5, 90].map((deg) => {
      const a = (deg * Math.PI) / 180;
      return [1 - rim + Math.cos(a) * rim, 1, rim - Math.sin(a) * rim, Math.cos(a), Math.sin(a)];
    }),
    [0, 1, 0, 0, 1],
  ];
  const vertices: number[] = [];
  const indices: number[] = [];
  for (let s = 0; s <= sides; s++) {
    const a = (s / sides) * Math.PI * 2;
    for (const [radius, end, drop, out, up] of profile) {
      vertices.push(Math.cos(a), Math.sin(a), radius!, end!, drop!, out!, up!, 0);
    }
  }
  const n = profile.length;
  for (let s = 0; s < sides; s++) {
    for (let i = 0; i < n - 1; i++) {
      const [a, b] = [s * n + i, (s + 1) * n + i];
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  return { vertices: new Float32Array(vertices), indices: new Uint32Array(indices) };
}
