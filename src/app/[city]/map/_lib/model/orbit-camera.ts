// The model's camera: it looks at a point of the floor from some way round and above. Like the
// diagram's camera it is held in pixels per diagram unit, so both views zoom alike.
import { mat4 } from "wgpu-matrix";

import type { Insets } from "@/app/[city]/map/_lib/use-pan-zoom";
import type { Area } from "@/lib/metro/types";

/** Across the diagram, up from the floor, down the diagram. */
export type Vec3 = [x: number, y: number, z: number];
export interface Px {
  x: number;
  y: number;
}

export interface Pose {
  x: number;
  z: number;
  /** Pixels per unit where the camera looks. */
  k: number;
  /** Turn and tilt in degrees; a tilt of 90 looks straight down. */
  yaw: number;
  pitch: number;
  /** Where in the view, in pixels, the point it looks at lands. */
  cx: number;
  cy: number;
}

export const MIN_K = 5;
export const MAX_K = 72;
const MIN_PITCH = 26;
const MAX_PITCH = 89;
/** A long lens keeps the far lines close to the size of the near ones. */
const FOV = (26 * Math.PI) / 180;

export const clamp = (min: number, v: number, max: number) => Math.min(max, Math.max(min, v));
export const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const rad = (deg: number) => (deg * Math.PI) / 180;
const easeOut = (t: number) => 1 - (1 - t) ** 4;
const easeInOut = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);

interface Move {
  from: Pose;
  to: Pose;
  at: number;
  ms: number;
  ease: (t: number) => number;
}

export class OrbitCamera {
  pose: Pose;
  width = 1;
  height = 1;
  readonly matrix = new Float32Array(16);
  eye: Vec3 = [0, 1, 0];
  #move: Move | null = null;
  #dirty = true;

  constructor(readonly bounds: Area) {
    this.pose = { x: (bounds.x1 + bounds.x2) / 2, z: (bounds.y1 + bounds.y2) / 2, k: 14, yaw: 0, pitch: MAX_PITCH, cx: 0, cy: 0 };
  }

  resize(width: number, height: number) {
    this.set({ ...this.pose, cx: this.pose.cx + (width - this.width) / 2, cy: this.pose.cy + (height - this.height) / 2 });
    [this.width, this.height] = [width, height];
    this.#aim();
  }

  set(pose: Pose) {
    this.pose = { ...pose, k: clamp(MIN_K, pose.k, MAX_K), pitch: clamp(MIN_PITCH, pose.pitch, MAX_PITCH) };
    this.#dirty = true;
    this.#aim();
  }

  stop() {
    this.#move = null;
  }

  get moving() {
    return this.#move !== null;
  }

  /** Glides to a pose, turning the short way round. Reduced motion goes there at once. */
  moveTo(to: Pose, ms: number, kind: "out" | "in-out" = "out") {
    this.stop();
    if (ms === 0 || calm()) return this.set(to);
    const yaw = this.pose.yaw + ((((to.yaw - this.pose.yaw) % 360) + 540) % 360) - 180;
    this.#move = { from: this.pose, to: { ...to, yaw }, at: 0, ms, ease: kind === "out" ? easeOut : easeInOut };
  }

  /** Advances any glide. Says whether the view changed since the last call. */
  step(seconds: number): boolean {
    const m = this.#move;
    if (m) {
      m.at = Math.min(m.ms, m.at + seconds * 1000);
      const e = m.ease(m.at / m.ms);
      const mix = (key: keyof Pose) => m.from[key] + (m.to[key] - m.from[key]) * e;
      this.set({
        x: mix("x"), z: mix("z"), k: m.from.k * (m.to.k / m.from.k) ** e,
        yaw: mix("yaw"), pitch: mix("pitch"), cx: mix("cx"), cy: mix("cy"),
      });
      if (m.at === m.ms) this.#move = null;
    }
    const changed = this.#dirty;
    this.#dirty = false;
    return changed;
  }

  #aim() {
    const { x, z, k, cx, cy } = this.pose;
    const [yaw, pitch] = [rad(this.pose.yaw), rad(this.pose.pitch)];
    const distance = this.height / 2 / (k * Math.tan(FOV / 2));
    const out: Vec3 = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
    const up: Vec3 = [-Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), -Math.cos(yaw) * Math.sin(pitch)];
    const look: Vec3 = [x, 0, z];
    this.eye = [look[0] + out[0] * distance, look[1] + out[1] * distance, look[2] + out[2] * distance];
    const lens = mat4.perspective(FOV, this.width / this.height, distance * 0.15, distance * 5 + 60);
    // Slide the picture so the point it looks at sits in the free part of the view.
    lens[8]! -= (cx - this.width / 2) / (this.width / 2);
    lens[9]! += (cy - this.height / 2) / (this.height / 2);
    mat4.multiply(lens, mat4.lookAt(this.eye, look, up), this.matrix);
  }

  /** Where a point lands in the view, or null when it is behind the camera or right beside it. */
  project([x, y, z]: Vec3): Px | null {
    const m = this.matrix;
    const w = m[3]! * x + m[7]! * y + m[11]! * z + m[15]!;
    const distance = this.height / 2 / (this.pose.k * Math.tan(FOV / 2));
    if (w < distance * 0.2) return null;
    return {
      x: ((m[0]! * x + m[4]! * y + m[8]! * z + m[12]!) / w / 2 + 0.5) * this.width,
      y: (0.5 - (m[1]! * x + m[5]! * y + m[9]! * z + m[13]!) / w / 2) * this.height,
    };
  }

  /** How far a shift in pixels goes on the floor, near the point the camera looks at. */
  #onFloor(dx: number, dy: number): { x: number; z: number } {
    const { k, yaw, pitch } = this.pose;
    const [s, c] = [Math.sin(rad(yaw)), Math.cos(rad(yaw))];
    const [across, down] = [dx / k, dy / (k * Math.sin(rad(pitch)))];
    return { x: across * c + down * s, z: -across * s + down * c };
  }

  /** The spot of the floor under a point of the view. */
  floorAt({ x, y }: Px): { x: number; z: number } {
    const d = this.#onFloor(x - this.pose.cx, y - this.pose.cy);
    return { x: this.pose.x + d.x, z: this.pose.z + d.z };
  }

  /** The pose after dragging the floor by some pixels. */
  dragged(from: Pose, dx: number, dy: number): Pose {
    const d = this.#onFloor(dx, dy);
    return { ...from, x: from.x - d.x, z: from.z - d.z };
  }

  /** The pose after zooming around a point of the view that stays put. */
  zoomed(from: Pose, factor: number, at: Px): Pose {
    const k = clamp(MIN_K, from.k * factor, MAX_K);
    const d = this.#onFloor(at.x - from.cx, at.y - from.cy);
    const kept = 1 - from.k / k;
    return { ...from, k, x: from.x + d.x * kept, z: from.z + d.z * kept };
  }

  /** The nearest pose that looks at the model rather than past its edge. */
  within(pose: Pose): Pose {
    const { x1, x2, y1, y2 } = this.bounds;
    return { ...pose, x: clamp(x1, pose.x, x2), z: clamp(y1, pose.z, y2) };
  }

  /** The pose that fits some points into the part of the view the insets leave free. */
  framing(points: Vec3[], insets: Insets, limit: number, turn: Pick<Pose, "yaw" | "pitch">): Pose {
    const w = Math.max(40, this.width - insets.left - insets.right);
    const h = Math.max(40, this.height - insets.top - insets.bottom);
    const [cx, cy] = [insets.left + w / 2, insets.top + h / 2];
    const mean = (axis: 0 | 2) => points.reduce((sum, p) => sum + p[axis], 0) / points.length;
    const trial = new OrbitCamera(this.bounds);
    [trial.width, trial.height] = [this.width, this.height];
    trial.set({ x: mean(0), z: mean(2), k: MIN_K, cx, cy, ...turn });
    for (let i = 0; i < 8; i++) {
      const seen = points.map((p) => trial.project(p)).filter((p) => p !== null);
      if (seen.length === 0) break;
      const [xs, ys] = [seen.map((p) => p.x), seen.map((p) => p.y)];
      const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const centred = trial.dragged(trial.pose, cx - (left + right) / 2, cy - (top + bottom) / 2);
      const fit = Math.min(w / Math.max(right - left, 1), h / Math.max(bottom - top, 1));
      trial.set({ ...centred, k: Math.min(limit, trial.pose.k * fit) });
    }
    return trial.pose;
  }
}
