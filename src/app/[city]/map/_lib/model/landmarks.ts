// Small buildings for the public places: simple massing, like the card models on a planner's table.
// Each fits a base about one unit across and faces the bottom of the diagram.
import type { PlaceKind } from "@/lib/metro/types";

/** Which of a building's materials a part is made of. */
const [BODY, ACCENT, DARK, GREEN] = [0, 1, 2, 3];
type Rgb = [number, number, number];
export const LANDMARK_FLOATS = 8;

/** Collects triangles: `[x, y, z, material, normal x, y, z, 0]` per corner. */
class Shape {
  readonly vertices: number[] = [];

  face(corners: [number, number, number][], material: number, normals?: [number, number, number][]) {
    const [a, b, c] = corners as [Rgb, Rgb, Rgb];
    const [u, v] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]] as [Rgb, Rgb];
    const flat: Rgb = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (let i = 1; i < corners.length - 1; i++) {
      for (const j of [0, i, i + 1]) this.vertices.push(...corners[j]!, material, ...(normals?.[j] ?? flat), 0);
    }
  }

  /** A block standing at height `y`, by its middle, width, height and depth; `taper` narrows its top. */
  box(x: number, y: number, z: number, w: number, h: number, depth: number, material = BODY, taper = 1) {
    const at = (sx: number, sz: number, top: number): Rgb => {
      const s = top ? taper : 1;
      return [x + (sx * w * s) / 2, y + top * h, z + (sz * depth * s) / 2];
    };
    const ring = [[-1, 1], [1, 1], [1, -1], [-1, -1]] as const;
    ring.forEach(([sx, sz], i) => {
      const [tx, tz] = ring[(i + 1) % 4]!;
      this.face([at(sx, sz, 0), at(tx, tz, 0), at(tx, tz, 1), at(sx, sz, 1)], material);
    });
    this.face(ring.map(([sx, sz]) => at(sx, sz, 1)), material);
    return this;
  }

  /** A turned shape from its outline, listed upwards as `[radius, height]`. */
  turned(x: number, z: number, outline: [number, number][], material = BODY, sides = 20) {
    const corner = (i: number, a: number): Rgb => [x + Math.cos(a) * outline[i]![0], outline[i]![1], z + Math.sin(a) * outline[i]![0]];
    for (let i = 0; i < outline.length - 1; i++) {
      const [[r0, y0], [r1, y1]] = [outline[i]!, outline[i + 1]!];
      const length = Math.hypot(r1 - r0, y1 - y0) || 1;
      const [out, up] = [(y1 - y0) / length, (r0 - r1) / length];
      for (let s = 0; s < sides; s++) {
        const [a, b] = [(s / sides) * Math.PI * 2, ((s + 1) / sides) * Math.PI * 2];
        const n = (t: number): Rgb => [Math.cos(t) * out, up, Math.sin(t) * out];
        this.face([corner(i, b), corner(i, a), corner(i + 1, a), corner(i + 1, b)], material, [n(b), n(a), n(a), n(b)]);
      }
    }
    return this;
  }

  dome(x: number, y: number, z: number, r: number, material = ACCENT, bulge = 1.05) {
    const outline = Array.from({ length: 8 }, (_, i): [number, number] => {
      const a = (i / 7) * (Math.PI / 2);
      return [Math.max(0.001, Math.cos(a) * r), y + Math.sin(a) * r * bulge];
    });
    return this.turned(x, z, outline, material).turned(x, z, [[r * 0.07, y + r * bulge * 0.96], [0.001, y + r * bulge * 1.45]], material, 8);
  }

  tree(x: number, z: number, size = 1) {
    this.turned(x, z, [[0.018 * size, 0], [0.018 * size, 0.1 * size]], DARK, 6);
    return this.turned(x, z, [[0.001, 0.06 * size], [0.11 * size, 0.13 * size], [0.12 * size, 0.2 * size], [0.07 * size, 0.3 * size], [0.001, 0.34 * size]], GREEN, 10);
  }

  /** An arch seen from the front: two piers with a curve between them. */
  arch(x: number, y: number, z: number, w: number, h: number, depth: number, open: number, material = BODY) {
    const pier = (w - open) / 2;
    const spring = h * 0.5;
    this.box(x - (open + pier) / 2, y, z, pier, h, depth, material).box(x + (open + pier) / 2, y, z, pier, h, depth, material);
    const steps = 10;
    for (let i = 0; i < steps; i++) {
      const at = (j: number) => {
        const a = Math.PI - (j / steps) * Math.PI;
        return [x + (Math.cos(a) * open) / 2, y + spring + (Math.sin(a) * open) / 2] as const;
      };
      const [[ax, ay], [bx, by]] = [at(i), at(i + 1)];
      const [front, back] = [z + depth / 2, z - depth / 2];
      this.face([[ax, ay, front], [bx, by, front], [bx, y + h, front], [ax, y + h, front]], material);
      this.face([[bx, by, back], [ax, ay, back], [ax, y + h, back], [bx, y + h, back]], material);
      this.face([[ax, ay, back], [bx, by, back], [bx, by, front], [ax, ay, front]], material);
      this.face([[ax, y + h, front], [bx, y + h, front], [bx, y + h, back], [ax, y + h, back]], material);
    }
    return this;
  }
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const circle = (n: number, r: number, turn = 0) =>
  range(n).map((i) => [Math.cos(((i + turn) / n) * Math.PI * 2) * r, Math.sin(((i + turn) / n) * Math.PI * 2) * r] as const);

const BUILDERS: Record<PlaceKind, (s: Shape) => void> = {
  gate: (s) => {
    s.box(0, 0, 0, 0.92, 0.05, 0.6).arch(0, 0.05, 0, 0.66, 0.86, 0.3, 0.3);
    s.box(0, 0.91, 0, 0.74, 0.05, 0.38).box(0, 0.96, 0, 0.52, 0.08, 0.28).box(0, 1.04, 0, 0.3, 0.05, 0.2);
  },
  fort: (s) => {
    s.box(0, 0, 0, 1.24, 0.3, 0.3);
    for (const x of range(12)) s.box(-0.572 + x * 0.104, 0.3, 0.11, 0.06, 0.05, 0.06);
    for (const x of [-0.19, 0.19]) {
      s.turned(x, 0.14, [[0.12, 0], [0.1, 0.62], [0.13, 0.63], [0.13, 0.67], [0.001, 0.67]]).dome(x, 0.67, 0.14, 0.085);
    }
    s.box(0, 0, 0.12, 0.3, 0.52, 0.2).box(0, 0, 0.225, 0.13, 0.28, 0.01, DARK);
    for (const x of [-0.1, -0.033, 0.033, 0.1]) s.dome(x, 0.52, 0.12, 0.032);
    for (const x of [-0.6, 0.6]) s.turned(x, 0.05, [[0.1, 0], [0.085, 0.42], [0.001, 0.42]]).dome(x, 0.42, 0.05, 0.065);
  },
  minar: (s) => {
    let y = 0;
    let r = 0.19;
    s.turned(0, 0, [[0.34, 0], [0.34, 0.05], [0.001, 0.05]]);
    for (const [i, h] of [0.5, 0.34, 0.26, 0.2, 0.16].entries()) {
      const top = r * 0.82;
      s.turned(0, 0, [[r, y], [top, y + h], [top * 1.35, y + h + 0.015], [top * 1.35, y + h + 0.045], [0.001, y + h + 0.045]], i < 3 ? BODY : ACCENT);
      y += h + 0.045;
      r = top * 0.94;
    }
    s.dome(0, y, 0, r * 0.8, ACCENT);
  },
  lotus: (s) => {
    s.turned(0, 0, [[0.62, 0], [0.62, 0.04], [0.001, 0.04]], ACCENT, 27);
    // Three rings of petals, each folded along its middle.
    for (const [count, turn, foot, out, h] of [[9, 0, 0.26, 0.52, 0.3], [9, 0.5, 0.2, 0.36, 0.52], [9, 0, 0.14, 0.1, 0.72]] as const) {
      const tips = circle(count, out, turn);
      const feet = circle(count, foot, turn);
      const left = circle(count, foot * 1.1, turn - 0.5);
      const right = circle(count, foot * 1.1, turn + 0.5);
      for (const i of range(count)) {
        const [tip, base, l, r] = [tips[i]!, feet[i]!, left[i]!, right[i]!];
        const belly: Rgb = [base[0] * 1.45, h * 0.5, base[1] * 1.45];
        const top: Rgb = [tip[0], h, tip[1]];
        for (const side of [l, r]) {
          s.face([[side[0], 0.04, side[1]], [base[0] * 1.2, 0.04, base[1] * 1.2], belly], BODY);
          s.face([[side[0], 0.04, side[1]], belly, top], BODY);
        }
      }
    }
  },
  temple: (s) => {
    s.box(0, 0, 0, 1.04, 0.07, 0.8).box(0, 0.07, 0, 0.88, 0.05, 0.66).box(0, 0.12, 0, 0.72, 0.22, 0.52);
    for (const x of range(6)) s.box(-0.3 + x * 0.12, 0.12, 0.29, 0.035, 0.2, 0.035);
    s.box(0, 0.32, 0.27, 0.72, 0.04, 0.12);
    const spire = (x: number, z: number, y: number, r: number, h: number) =>
      s.turned(x, z, [[r, y], [r * 0.96, y + h * 0.3], [r * 0.74, y + h * 0.6], [r * 0.36, y + h * 0.88], [r * 0.42, y + h * 0.91], [r * 0.3, y + h * 0.96], [0.001, y + h * 1.1]], BODY, 12);
    spire(0, -0.04, 0.34, 0.2, 0.62);
    for (const [x, z] of [[-0.26, 0.12], [0.26, 0.12], [-0.26, -0.16], [0.26, -0.16]] as const) spire(x, z, 0.34, 0.1, 0.28);
    s.dome(0, 0.34, 0.19, 0.09, ACCENT);
  },
  gurdwara: (s) => {
    s.box(0, 0, 0, 0.98, 0.06, 0.76).box(0, 0.06, 0, 0.7, 0.34, 0.5).box(0, 0.4, 0, 0.76, 0.03, 0.56);
    for (const x of [-0.21, 0, 0.21]) s.box(x, 0.06, 0.252, 0.11, 0.22, 0.01, DARK);
    s.box(0, 0.43, 0, 0.34, 0.12, 0.34).dome(0, 0.55, 0, 0.18, ACCENT, 1.2);
    for (const [x, z] of [[-0.31, 0.21], [0.31, 0.21], [-0.31, -0.21], [0.31, -0.21]] as const) s.box(x, 0.43, z, 0.09, 0.07, 0.09).dome(x, 0.5, z, 0.052, ACCENT, 1.2);
    s.turned(0.43, 0.3, [[0.012, 0.06], [0.008, 0.95], [0.001, 0.98]], ACCENT, 6);
  },
  mosque: (s) => {
    s.box(0, 0, 0, 1.12, 0.09, 0.74).box(0, 0.09, -0.08, 0.86, 0.28, 0.32).box(0, 0.09, 0.08, 0.26, 0.42, 0.08).box(0, 0.09, 0.122, 0.13, 0.28, 0.01, DARK);
    for (const x of [-0.31, -0.2, 0.2, 0.31]) s.box(x, 0.09, 0.082, 0.065, 0.18, 0.01, DARK);
    s.dome(0, 0.37, -0.1, 0.17, ACCENT, 1.25).dome(-0.28, 0.37, -0.1, 0.125, ACCENT, 1.25).dome(0.28, 0.37, -0.1, 0.125, ACCENT, 1.25);
    for (const x of [-0.48, 0.48]) s.turned(x, 0.05, [[0.052, 0.09], [0.04, 0.8], [0.06, 0.81], [0.06, 0.84], [0.001, 0.84]], BODY, 12).dome(x, 0.84, 0.05, 0.042);
  },
  tomb: (s) => {
    s.box(0, 0, 0, 1.06, 0.13, 0.94).box(0, 0.13, 0, 0.64, 0.38, 0.56).box(0, 0.13, 0.285, 0.24, 0.42, 0.03).box(0, 0.13, 0.303, 0.13, 0.27, 0.01, DARK);
    for (const x of [-0.22, 0.22]) s.box(x, 0.17, 0.283, 0.09, 0.2, 0.01, DARK);
    s.turned(0, 0, [[0.18, 0.51], [0.18, 0.62], [0.2, 0.63]], ACCENT).dome(0, 0.62, 0, 0.21, ACCENT, 1.2);
    for (const [x, z] of [[-0.26, 0.22], [0.26, 0.22], [-0.26, -0.22], [0.26, -0.22]] as const) s.box(x, 0.51, z, 0.07, 0.07, 0.07).dome(x, 0.58, z, 0.05, ACCENT);
  },
  /** A white tomb between four minarets, on a wide plinth. */
  mausoleum: (s) => {
    s.box(0, 0, 0, 1.24, 0.09, 1.06).box(0, 0.09, 0, 0.6, 0.36, 0.54);
    s.box(0, 0.09, 0.272, 0.24, 0.42, 0.03).box(0, 0.09, 0.29, 0.13, 0.28, 0.01, DARK);
    for (const x of [-0.21, 0.21]) for (const y of [0.13, 0.29]) s.box(x, y, 0.272, 0.08, 0.12, 0.01, DARK);
    s.turned(0, 0, [[0.16, 0.45], [0.16, 0.56], [0.17, 0.57]], ACCENT).dome(0, 0.57, 0, 0.21, ACCENT, 1.35);
    for (const [x, z] of [[-0.21, 0.18], [0.21, 0.18], [-0.21, -0.18], [0.21, -0.18]] as const) s.box(x, 0.45, z, 0.08, 0.06, 0.08).dome(x, 0.51, z, 0.055, ACCENT);
    for (const [x, z] of [[-0.55, 0.46], [0.55, 0.46], [-0.55, -0.46], [0.55, -0.46]] as const) {
      s.turned(x, z, [[0.05, 0.09], [0.036, 0.78], [0.055, 0.79], [0.055, 0.81], [0.001, 0.81]], BODY, 12).dome(x, 0.81, z, 0.04);
    }
  },
  /** A screen of small windows, stepping up to its middle. */
  facade: (s) => {
    s.box(0, 0, -0.04, 1.2, 0.2, 0.3);
    const storeys = [9, 9, 7, 5, 3];
    for (const [i, bays] of storeys.entries()) {
      const y = 0.2 + i * 0.16;
      s.box(0, y, -0.04, bays * 0.12, 0.16, 0.2 - i * 0.02);
      for (const b of range(bays)) {
        const x = (b - (bays - 1) / 2) * 0.12;
        s.box(x, y + 0.02, 0.08 - i * 0.01, 0.085, 0.1, 0.05).box(x, y + 0.04, 0.106 - i * 0.01, 0.045, 0.06, 0.005, DARK);
        s.dome(x, y + 0.12, 0.08 - i * 0.01, 0.04);
      }
    }
    s.box(0, 0, 0.115, 0.16, 0.17, 0.01, DARK);
  },
  palace: (s) => {
    s.box(0, 0, 0, 1.24, 0.07, 0.6).box(0, 0.07, -0.04, 1.12, 0.24, 0.36).box(0, 0.31, -0.04, 1.18, 0.03, 0.42).box(0, 0.07, 0.04, 0.42, 0.3, 0.42);
    for (const x of range(6)) s.box(-0.175 + x * 0.07, 0.07, 0.265, 0.025, 0.27, 0.025);
    s.box(0, 0.37, 0.05, 0.48, 0.03, 0.48).turned(0, 0, [[0.15, 0.4], [0.15, 0.52], [0.17, 0.53]], BODY).dome(0, 0.53, 0, 0.17, ACCENT, 0.9);
  },
  observatory: (s) => {
    const [w, front, back, h] = [0.1, 0.46, -0.3, 0.74];
    for (const x of [-w / 2, w / 2]) s.face([[x, 0, front], [x, 0, back], [x, h, back]], BODY);
    s.face([[-w / 2, 0, front], [w / 2, 0, front], [w / 2, h, back], [-w / 2, h, back]], ACCENT);
    s.box(0, 0, back, w, h, 0.02);
    for (const side of [-1, 1]) {
      for (const i of range(9)) {
        const at = (j: number) => [side * (0.05 + Math.sin((j / 9) * (Math.PI / 2)) * 0.44), 0.36 - Math.cos((j / 9) * (Math.PI / 2)) * 0.32] as const;
        const [[ax, ay], [bx, by]] = [at(i), at(i + 1)];
        s.box((ax + bx) / 2, 0, 0.02, Math.abs(bx - ax) + 0.004, (ay + by) / 2 + 0.03, 0.16);
      }
    }
    s.turned(0.38, 0.36, [[0.13, 0], [0.13, 0.12], [0.1, 0.12], [0.09, 0.05], [0.001, 0.03]]);
  },
  stadium: (s) => {
    s.turned(0, 0, [[0.5, 0], [0.62, 0.3], [0.6, 0.33], [0.36, 0.08], [0.34, 0.05]], BODY, 36);
    s.turned(0, 0, [[0.36, 0.035], [0.001, 0.036]], GREEN, 36);
    for (const [x, z] of circle(24, 0.6)) s.box(x, 0, z, 0.02, 0.38, 0.02, ACCENT);
    s.turned(0, 0, [[0.62, 0.38], [0.46, 0.42], [0.46, 0.43], [0.62, 0.4]], ACCENT, 36);
  },
  market: (s) => {
    const stalls = [[-0.34, 0.14, 0.26], [0, 0.18, 0.32], [0.34, 0.14, 0.24], [-0.2, -0.24, 0.4], [0.2, -0.24, 0.34]] as const;
    for (const [i, [x, z, h]] of stalls.entries()) {
      s.box(x, 0, z, 0.29, h, 0.26).box(x, 0.02, z + 0.132, 0.2, 0.1, 0.01, DARK);
      s.box(x, 0.14, z + 0.17, 0.3, 0.035, 0.1, i % 2 ? GREEN : ACCENT, 0.86);
    }
  },
  mall: (s) => {
    s.box(0, 0, 0, 1.12, 0.36, 0.66).box(-0.1, 0.36, -0.06, 0.76, 0.16, 0.46).box(0.24, 0, 0.12, 0.34, 0.62, 0.5, ACCENT);
    for (const y of [0.1, 0.22]) s.box(-0.2, y, 0.332, 0.5, 0.05, 0.01, DARK);
    for (const y of range(4)) s.box(0.24, 0.1 + y * 0.12, 0.372, 0.26, 0.05, 0.01, DARK);
  },
  offices: (s) => {
    const towers = [[-0.3, 0.08, 0.26, 0.86], [0.04, -0.14, 0.28, 1.2], [0.34, 0.1, 0.24, 0.7], [-0.02, 0.24, 0.2, 0.44]] as const;
    for (const [i, [x, z, w, h]] of towers.entries()) {
      s.box(x, 0, z, w, h, w, i % 2 ? ACCENT : BODY);
      for (const f of range(Math.floor(h / 0.11) - 1)) s.box(x, 0.08 + f * 0.11, z, w + 0.012, 0.045, w + 0.012, DARK);
    }
  },
  hospital: (s) => {
    s.box(0, 0, -0.06, 0.94, 0.42, 0.4).box(0, 0, 0.02, 0.38, 0.72, 0.42);
    for (const y of [0.1, 0.24]) for (const x of [-0.33, 0.33]) s.box(x, y, 0.142, 0.2, 0.06, 0.01, DARK);
    s.box(0, 0.42, 0.235, 0.07, 0.22, 0.02, ACCENT).box(0, 0.495, 0.236, 0.22, 0.07, 0.02, ACCENT).box(0, 0, 0.235, 0.16, 0.16, 0.02, DARK);
  },
  campus: (s) => {
    s.box(-0.14, 0, -0.16, 0.74, 0.34, 0.24).box(-0.4, 0, 0.12, 0.22, 0.26, 0.36).box(0.12, 0, -0.16, 0.16, 0.6, 0.27, ACCENT);
    for (const y of [0.08, 0.2]) s.box(-0.18, y, -0.038, 0.4, 0.05, 0.01, DARK);
    s.box(0.12, 0.44, -0.022, 0.09, 0.09, 0.01, DARK).tree(0.02, 0.2, 0.9).tree(0.3, 0.12, 1.1).tree(0.44, -0.14, 0.9).tree(0.22, 0.36, 0.8);
  },
  park: (s) => {
    s.turned(0, 0, [[0.6, 0], [0.58, 0.03], [0.001, 0.035]], GREEN, 28).turned(0.14, 0.2, [[0.18, 0.037], [0.001, 0.038]], ACCENT, 20);
    s.tree(-0.3, 0.1, 1.5).tree(-0.12, -0.26, 1.7).tree(0.24, -0.2, 1.4).tree(-0.18, 0.34, 1.1).tree(0.42, 0.02, 1.2).tree(-0.42, -0.14, 1.1);
  },
  railway: (s) => {
    s.box(0, 0, 0.18, 1.14, 0.3, 0.24).box(0, 0, 0.2, 0.28, 0.46, 0.28, ACCENT).box(0, 0.24, 0.345, 0.13, 0.13, 0.01).box(0, 0.02, 0.345, 0.14, 0.14, 0.01, DARK);
    for (const x of [-0.42, -0.28, 0.28, 0.42]) s.box(x, 0.06, 0.302, 0.08, 0.15, 0.01, DARK);
    const steps = 10;
    for (const i of range(steps)) {
      const at = (j: number) => {
        const a = (j / steps) * Math.PI;
        return [Math.cos(a) * 0.24 - 0.2, Math.sin(a) * 0.24 + 0.08] as const;
      };
      const [[az, ay], [bz, by]] = [at(i), at(i + 1)];
      s.face([[-0.52, ay, az], [0.52, ay, az], [0.52, by, bz], [-0.52, by, bz]], i % 3 === 1 ? DARK : BODY);
    }
  },
  airport: (s) => {
    for (const i of range(5)) s.box(-0.44 + i * 0.2, 0, 0, 0.2, 0.24 + Math.sin((i / 4) * Math.PI) * 0.1, 0.46);
    s.box(-0.04, 0.06, 0.232, 0.94, 0.13, 0.01, DARK);
    s.turned(0.54, -0.1, [[0.055, 0], [0.045, 0.72], [0.12, 0.8], [0.13, 0.9], [0.1, 0.94], [0.001, 0.95]], ACCENT, 14).turned(0.54, -0.1, [[0.127, 0.82], [0.134, 0.88]], DARK, 14);
    // A plane out in front.
    s.box(-0.1, 0.07, 0.44, 0.44, 0.06, 0.06).box(-0.08, 0.085, 0.44, 0.1, 0.015, 0.42).box(-0.29, 0.1, 0.44, 0.06, 0.12, 0.015, ACCENT).box(-0.29, 0.1, 0.44, 0.05, 0.012, 0.16);
  },
  wheel: (s) => {
    const [y, r] = [0.56, 0.44];
    const rim = circle(20, r);
    rim.forEach(([x, up], i) => {
      const [nx, nup] = rim[(i + 1) % 20]!;
      for (const z of [-0.05, 0.05]) {
        s.face([[x, y + up, z], [nx, y + nup, z], [nx * 0.92, y + nup * 0.92, z], [x * 0.92, y + up * 0.92, z]], ACCENT);
      }
      s.face([[x, y + up, -0.05], [nx, y + nup, -0.05], [nx, y + nup, 0.05], [x, y + up, 0.05]], ACCENT);
      if (i % 2 === 0) {
        s.face([[x * 0.92, y + up * 0.92 - 0.008, 0], [x * 0.92, y + up * 0.92 + 0.008, 0], [0, y + 0.012, 0], [0, y - 0.012, 0]], DARK);
        s.box(x * 1.03, y + up * 1.03 - 0.05, 0, 0.075, 0.075, 0.09, i % 4 ? BODY : GREEN);
      }
    });
    for (const x of [-0.22, 0.22]) s.face([[x - 0.03, 0, 0.08], [x + 0.03, 0, 0.08], [0.02, y, 0.08], [-0.02, y, 0.08]], BODY);
    s.box(0, 0, 0, 0.7, 0.05, 0.36);
  },
};

/** What each kind is built of: walls, then domes, trim or signs. Linear light. */
const STONE: Record<"red" | "pink" | "sand" | "marble" | "concrete" | "steel" | "gold" | "blue" | "water", Rgb> = {
  red: [0.5, 0.17, 0.1],
  pink: [0.66, 0.27, 0.18],
  sand: [0.72, 0.5, 0.31],
  marble: [0.9, 0.87, 0.81],
  concrete: [0.72, 0.74, 0.76],
  steel: [0.42, 0.52, 0.62],
  gold: [0.86, 0.52, 0.1],
  blue: [0.1, 0.27, 0.62],
  water: [0.3, 0.52, 0.66],
};
export const MATERIALS: Record<PlaceKind, [walls: Rgb, trim: Rgb]> = {
  airport: [STONE.marble, STONE.steel],
  campus: [STONE.sand, STONE.red],
  facade: [STONE.pink, STONE.marble],
  fort: [STONE.red, STONE.marble],
  gate: [STONE.sand, STONE.sand],
  gurdwara: [STONE.marble, STONE.gold],
  hospital: [STONE.marble, [0.7, 0.05, 0.05]],
  lotus: [STONE.marble, STONE.water],
  mall: [STONE.concrete, STONE.blue],
  market: [STONE.sand, STONE.red],
  mausoleum: [STONE.marble, STONE.marble],
  minar: [STONE.red, STONE.sand],
  mosque: [STONE.red, STONE.marble],
  observatory: [STONE.red, STONE.sand],
  offices: [STONE.steel, STONE.concrete],
  palace: [STONE.sand, STONE.steel],
  park: [STONE.sand, STONE.water],
  railway: [STONE.concrete, STONE.red],
  stadium: [STONE.concrete, STONE.marble],
  temple: [STONE.sand, STONE.gold],
  tomb: [STONE.red, STONE.marble],
  wheel: [STONE.concrete, STONE.blue],
};

/** Every kind's triangles in one list, and which part of it each kind is. */
export function landmarkMesh() {
  const vertices: number[] = [];
  const parts = new Map<PlaceKind, { first: number; count: number }>();
  for (const kind of Object.keys(BUILDERS) as PlaceKind[]) {
    const shape = new Shape();
    BUILDERS[kind](shape);
    parts.set(kind, { first: vertices.length / LANDMARK_FLOATS, count: shape.vertices.length / LANDMARK_FLOATS });
    for (const v of shape.vertices) vertices.push(v);
  }
  return { vertices: new Float32Array(vertices), parts };
}

const heights = new Map<PlaceKind, number>();
/** How tall a kind of building is, for a base one unit across. */
export function landmarkHeight(kind: PlaceKind): number {
  let height = heights.get(kind);
  if (height === undefined) {
    const shape = new Shape();
    BUILDERS[kind](shape);
    height = 0;
    for (let i = 1; i < shape.vertices.length; i += LANDMARK_FLOATS) height = Math.max(height, shape.vertices[i]!);
    heights.set(kind, height);
  }
  return height;
}
