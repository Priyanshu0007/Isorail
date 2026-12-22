// What the 3D model holds and how it moves: every line, station mark, train and public place.
// The renderer draws this state and the names on top follow it, so the two never disagree.
import type { Pt, Schematic, SchematicLeg, SchematicStation } from "@/lib/metro/schematic";

import { TRACK_THICKNESS, TRACK_WIDTH } from "./mesh";
import { MATERIALS } from "./landmarks";
import type { OrbitCamera, Vec3 } from "./orbit-camera";
import type { PlaceSpot } from "./place-spots";

/**
 * The track lies flat. Where lines cross, one lies a hair above the other, or the two would flicker
 * into each other: lines with the same number never cross.
 */
const ORDER: Record<string, number> = {
  "airport-express": 0,
  violet: 1,
  yellow: 2, grey: 2, green: 2, "green-branch": 2,
  red: 3, blue: 3, "blue-vaishali": 3, "rapid-metro": 3, aqua: 3,
  magenta: 4, "magenta-extension": 4,
  pink: 5, "pink-extension": 5,
};
const HAIR = 0.008;
/** The trip lies over all of them. */
const TRIP_ORDER = 7;

/** The Yamuna, drawn like a line of the diagram. Every bridge is between the two right stations. */
export const RIVER: Pt[] = [
  [24.4, -60], [24.4, 7.2], [23.7, 7.9], [23.7, 9.2], [33.8, 19.3], [33.8, 22.9], [35.9, 25], [35.9, 90],
];
export const RIVER_NAME_AT: Vec3 = [24.4, 0, -4.5];

/** Trips have at most this many trains and walks drawn; the longest real ones have six. */
export const MAX_LEGS = 8;
export const POST_FLOATS = 8;
export const CAR_FLOATS = 12;
export const CARS = 4;
export const PLACE_FLOATS = 12;
export const MAX_PLACES = 80;

type Rgb = [number, number, number];

/** A value that eases towards its target. */
class Eased {
  value: number;
  target: number;
  constructor(value: number) {
    this.value = this.target = value;
  }
  to(target: number) {
    this.target = target;
  }
  /** Says whether it is still on its way. */
  step(seconds: number, pace: number): boolean {
    if (this.value === this.target) return false;
    this.value += (this.target - this.value) * (1 - Math.exp(-seconds / pace));
    if (Math.abs(this.target - this.value) < 0.002) this.value = this.target;
    return true;
  }
  finish() {
    this.value = this.target;
  }
}

/** Walks are the same grey by day and night. */
const WALK_COLOR = "#7d838b";

/** One strip of track: a line of the network, a walk, or a leg of the trip laid over them. */
export interface Strip {
  /** Null for a walk. */
  lineId: string | null;
  color: Rgb;
  order: number;
  /** 1 is stepped back behind the trip or the picked line. */
  fade: Eased;
  swell: Eased;
  /** How far along it is drawn. */
  reveal: number;
}

export interface Trip {
  legs: SchematicLeg[];
}

export interface Scene {
  trip: Trip | null;
  focusId: string | null;
  /** Stations ringed in full ink. */
  strong: Set<string>;
}

/** Only public places this close to where the rider zooms in stand, in diagram units. */
const PLACES_REACH = 6;

const REVEAL_S = 0.9;
/** Units the train covers in a second, and the longest a whole trip may take: it is all over in 5 s. */
const TRAIN_SPEED = 5;
const TRAIN_MAX_S = 4.4;

/** A hex colour as the renderer mixes them: linear light, 0 to 1. The CSS build shortens some to `#fff`. */
export function linear(color: string, fallback: Rgb = [0.5, 0.5, 0.5]): Rgb {
  const short = color.trim().replace(/^#(.)(.)(.)$/, "#$1$1$2$2$3$3");
  const hex = /^#([0-9a-f]{6})$/i.exec(short)?.[1];
  if (!hex) return fallback;
  return [0, 2, 4].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as Rgb;
}

export class NetworkModel {
  readonly lines: Strip[];
  readonly walks: Strip[];
  legs: Strip[] = [];
  /** How much thicker than life track is drawn, so it stays visible from far away. */
  girth = 1;
  /** The public places, grouped by kind so each kind is drawn in one go. */
  places: { spot: PlaceSpot; size: number; grow: Eased }[] = [];
  /** The zooms from which the best known places stand, and then every one of them. */
  placesFrom = { major: 16, all: 23 };
  #placesOn = true;
  #scene: Scene = { trip: null, focusId: null, strong: new Set() };
  #tripSince = Infinity;
  #posts: { station: SchematicStation; lines: number[]; fade: Eased; ring: Eased }[];
  #postOf = new Map<string, number>();

  constructor(readonly schematic: Schematic) {
    this.lines = schematic.lines.map((l) => ({
      lineId: l.id, color: linear(l.color), order: ORDER[l.id] ?? 6,
      fade: new Eased(0), swell: new Eased(0), reveal: 1e6,
    }));
    this.walks = schematic.walks.map(() => ({
      lineId: null, color: linear(WALK_COLOR), order: 0, fade: new Eased(0), swell: new Eased(0), reveal: 1e6,
    }));
    this.#posts = [...schematic.stations.values()].map((station, i) => {
      this.#postOf.set(station.id, i);
      const lines = schematic.lines.flatMap((l, slot) => (l.indexOf.has(station.id) ? [slot] : []));
      return { station, lines, fade: new Eased(0), ring: new Eased(station.interchange ? 1 : 0) };
    });
  }

  get strips(): Strip[] {
    return [...this.lines, ...this.walks, ...this.legs];
  }
  get trip() {
    return this.#scene.trip;
  }

  // --- Changes -------------------------------------------------------------------

  /** Shows a trip, a picked line or everything. */
  show(scene: Scene, instant = false) {
    const newTrip = scene.trip !== this.#scene.trip;
    this.#scene = scene;
    const on = scene.trip ? new Set(scene.trip.legs.flatMap((l) => l.stationIds)) : null;
    this.lines.forEach((l) => {
      const back = scene.trip !== null || (scene.focusId !== null && l.lineId !== scene.focusId);
      l.fade.to(back ? 1 : 0);
      l.swell.to(0);
      if (instant) l.fade.finish();
    });
    this.walks.forEach((w, i) => {
      const beside = this.schematic.walks[i]!.stationIds.some((id) => this.#onLine(scene.focusId, id));
      w.fade.to(scene.trip || (scene.focusId && !beside) ? 1 : 0);
      if (instant) w.fade.finish();
    });
    for (const p of this.#posts) {
      const shown = on ? on.has(p.station.id) : !scene.focusId || p.lines.some((s) => this.lines[s]!.lineId === scene.focusId);
      p.fade.to(shown ? 0 : 1);
      p.ring.to(scene.strong.has(p.station.id) ? 1 : p.station.interchange ? 0.38 : 0);
      if (instant) for (const v of [p.fade, p.ring]) v.finish();
    }
    if (newTrip) {
      this.legs = (scene.trip?.legs ?? []).slice(0, MAX_LEGS).map((leg) => {
        const line = this.lines.find((l) => l.lineId === leg.lineId);
        return {
          lineId: leg.lineId, color: line?.color ?? linear(WALK_COLOR), order: TRIP_ORDER,
          fade: new Eased(0), swell: new Eased(0), reveal: instant ? 1e6 : 0,
        };
      });
      this.runTrain(instant);
    }
  }

  /**
   * Keeps track between 6 and 22 pixels wide at a zoom of `k` pixels per unit, and raises the public
   * places around the spot the rider zooms into.
   */
  fitTo(k: number, spot: { x: number; z: number }) {
    this.girth = Math.min(22, Math.max(6, k * 0.4)) / k / TRACK_WIDTH;
    for (const p of this.places) {
      p.size = Math.min(1.6, Math.max(1, 25 / k)) * (p.spot.place.major ? 1.15 : 1);
      const close = this.#placesOn && k >= (p.spot.place.major ? this.placesFrom.major : this.placesFrom.all);
      // One that stands gets a little more reach, so it doesn't come and go at the edge.
      const reach = PLACES_REACH * (p.grow.target === 1 ? 1.12 : 1);
      const near = Math.hypot(p.spot.at[0] - spot.x, p.spot.at[1] - spot.z) < reach;
      p.grow.to(close && near && this.#alongScene(p.spot.place.stationId) ? 1 : 0);
    }
  }

  /** Tells it the zoom a view starts at, where no place stands yet: they come up on the way in. */
  opensAt(k: number) {
    this.placesFrom = { major: Math.min(56, Math.max(16, k * 1.2)), all: Math.min(62, Math.max(23, k * 1.6)) };
  }

  /** Lets the public places come up on the way in, or keeps them all down. */
  allowPlaces(on: boolean) {
    this.#placesOn = on;
  }

  setPlaces(spots: PlaceSpot[]) {
    this.places = [...spots]
      .sort((a, b) => a.place.kind.localeCompare(b.place.kind))
      .slice(0, MAX_PLACES)
      .map((spot) => ({ spot, size: 1, grow: new Eased(0) }));
  }

  /** On a trip or a picked line, only the places along it stand. */
  #alongScene(stationId: string): boolean {
    const { trip, focusId } = this.#scene;
    if (trip) return trip.legs.some((l) => l.stationIds.includes(stationId));
    return !focusId || this.#onLine(focusId, stationId);
  }

  #onLine(lineId: string | null, stationId: string): boolean {
    return this.schematic.lines.some((l) => l.id === lineId && l.indexOf.has(stationId));
  }

  /** Thickens the line under the pointer. */
  light(lineId: string | null) {
    for (const l of this.lines) l.swell.to(l.lineId === lineId && !this.#scene.trip ? 1 : 0);
  }

  /** Draws the trip on and sends its train off; with `parked`, both are already there. */
  runTrain(parked = false) {
    this.#tripSince = this.legs.length === 0 ? Infinity : parked ? 1e6 : 0;
  }

  /** Advances everything, and says what is still moving. */
  step(seconds: number): { shape: boolean; train: boolean } {
    let shape = false;
    for (const s of this.strips) {
      const fading = s.fade.step(seconds, 0.12);
      const swelling = s.swell.step(seconds, 0.05);
      shape = fading || swelling || shape;
    }
    for (const p of this.#posts) {
      const fading = p.fade.step(seconds, 0.12);
      const ringing = p.ring.step(seconds, 0.12);
      shape = fading || ringing || shape;
    }
    for (const p of this.places) {
      shape = p.grow.step(seconds, 0.14) || shape;
    }
    if (this.legs.length === 0) return { shape, train: false };

    const before = this.#tripSince;
    const total = this.#tripLength;
    const drawing = before < REVEAL_S;
    const riding = before < REVEAL_S + this.#rideSeconds;
    if (drawing || riding) this.#tripSince += seconds;
    // Only a fresh trip draws itself; sending the train again leaves the track in place.
    const drawn = total * Math.min(1, this.#tripSince / REVEAL_S) ** 0.8;
    let start = 0;
    this.legs.forEach((leg, i) => {
      const length = this.trip!.legs[i]!.length;
      leg.reveal = Math.max(leg.reveal, this.#tripSince >= REVEAL_S ? 1e6 : drawn - start);
      start += length;
    });
    return { shape: shape || drawing, train: riding };
  }

  get #tripLength() {
    return this.trip?.legs.reduce((sum, l) => sum + l.length, 0) ?? 0;
  }
  get #rideSeconds() {
    return Math.min(TRAIN_MAX_S, Math.max(2.5, this.#tripLength / TRAIN_SPEED));
  }

  // --- Heights -------------------------------------------------------------------

  /** The middle of a strip, which rests on the floor. */
  heightOf(s: Strip) {
    return (TRACK_THICKNESS / 2) * this.girth + s.order * HAIR;
  }

  /** The strips a station sits on: the trip's legs when it is part of one. */
  #stripsAt(id: string): Strip[] {
    const legs = this.trip ? this.legs.filter((_, i) => this.trip!.legs[i]!.stationIds.includes(id)) : [];
    return legs.length > 0 ? legs : this.#posts[this.#postOf.get(id)!]!.lines.map((slot) => this.lines[slot]!);
  }

  /** Where a station's mark ends. */
  stationTop(id: string): Vec3 {
    const { at } = this.schematic.stations.get(id)!;
    const [a, b] = [at[0]!, at.at(-1)!];
    const top = Math.max(...this.#stripsAt(id).map((s) => this.heightOf(s))) + (TRACK_THICKNESS / 2) * this.girth;
    return [(a[0] + b[0]) / 2, top + 0.035 * this.girth, (a[1] + b[1]) / 2];
  }

  // --- For the renderer ------------------------------------------------------------

  /** Fills one entry per station: centre, foot, top, radius, ring, fade, unused. */
  writePosts(out: Float32Array) {
    const g = this.girth;
    this.#posts.forEach((p, i) => {
      const [x, top, z] = this.stationTop(p.station.id);
      const wide = p.station.interchange || this.#scene.strong.has(p.station.id);
      const radius = TRACK_WIDTH * g * (wide ? 0.92 : 0.27);
      const foot = wide ? 0 : top - 0.06 * g;
      out.set([x, z, foot, top + (wide ? 0.05 * g : 0), radius, p.ring.value, p.fade.value, 0], i * POST_FLOATS);
    });
  }

  /** Fills one entry per public place: spot, size, how far it has risen, walls, unused, trim, unused. */
  writePlaces(out: Float32Array) {
    this.places.forEach(({ spot, size, grow }, i) => {
      const [walls, trim] = MATERIALS[spot.place.kind];
      out.set([...spot.at, size, grow.value, ...walls, 0, ...trim, 0], i * PLACE_FLOATS);
    });
  }

  /**
   * Fills the train's cars: position, size, direction, unused, colour, unused. Each leg has its own
   * train: it shrinks away at the change while the next one grows, like a rider changing over. No
   * train runs during a walk.
   */
  writeCars(out: Float32Array, carLength: number): number {
    const trip = this.trip;
    if (!trip || this.#tripSince === Infinity) return 0;
    const progress = Math.min(1, Math.max(0, (this.#tripSince - REVEAL_S * 0.6) / this.#rideSeconds));
    let travelled = progress * this.#tripLength;
    const g = Math.min(1.1, this.girth);
    for (let i = 0; i < this.legs.length; i++) {
      const [leg, strip] = [trip.legs[i]!, this.legs[i]!];
      const last = !trip.legs.slice(i + 1).some((l) => l.lineId !== null);
      if (travelled > leg.length && !last) {
        travelled -= leg.length;
        continue;
      }
      if (leg.lineId === null) return 0;
      const t = Math.min(1, travelled / leg.length);
      // Ease out of the first station and into the last one.
      const head = leg.length * (t * t * (3 - 2 * t));
      const spacing = (carLength + 0.07) * g;
      const size = Math.min(1, t * 9, last ? 1 : (1 - t) * 9);
      const y = this.heightOf(strip) + (TRACK_THICKNESS / 2) * this.girth + 0.2 * g;
      let count = 0;
      for (let c = 0; c < CARS; c++) {
        const s = head - spacing * c;
        if (s < -spacing * 0.5 || size <= 0.01) continue;
        const [front, back] = [pointAt(leg.points, s + carLength * g * 0.35), pointAt(leg.points, s - carLength * g * 0.35)];
        const length = Math.hypot(front[0] - back[0], front[1] - back[1]) || 1;
        const [dx, dz] = [(front[0] - back[0]) / length, (front[1] - back[1]) / length];
        out.set(
          [(front[0] + back[0]) / 2, y, (front[1] + back[1]) / 2, size * g, dx || 1e-4, dz, 0, 0, ...strip.color, 0],
          count++ * CAR_FLOATS,
        );
      }
      return count;
    }
    return 0;
  }
}

/** The point some way along a path, held at its ends. */
function pointAt(points: Pt[], distance: number): Pt {
  let left = Math.max(0, distance);
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1]!, points[i]!];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (left <= length && length > 0) return [a[0] + ((b[0] - a[0]) * left) / length, a[1] + ((b[1] - a[1]) * left) / length];
    left -= length;
  }
  return points.at(-1)!;
}

export interface Projected {
  schematic: Schematic;
  legs: SchematicLeg[];
}

/**
 * The model as it looks in the view: the same schematic with every point in pixels. Everything made
 * for the flat diagram (naming, badges, finding what is under a pointer) works on it unchanged.
 */
export function projectModel(model: NetworkModel, camera: OrbitCamera): Projected {
  const margin = 400;
  const onView = (p: { x: number; y: number } | null): Pt | null =>
    p && p.x > -margin && p.y > -margin && p.x < camera.width + margin && p.y < camera.height + margin ? [p.x, p.y] : null;

  const stations = new Map<string, SchematicStation>();
  const lines = model.schematic.lines.flatMap((line, slot) => {
    const y = model.heightOf(model.lines[slot]!);
    const stopAt = new Map([...line.indexOf].map(([id, index]) => [index, id]));
    // Track that leaves the view is cut there, into runs that are each a line of their own.
    const runs: { points: Pt[]; indexOf: Map<string, number> }[] = [];
    let run: (typeof runs)[number] | null = null;
    line.points.forEach(([x, z], i) => {
      const p = onView(camera.project([x, y, z]));
      if (!p) {
        run = null;
        return;
      }
      if (!run) runs.push((run = { points: [], indexOf: new Map() }));
      run.points.push(p);
      const id = stopAt.get(i);
      if (!id) return;
      run.indexOf.set(id, run.points.length - 1);
      const station = model.schematic.stations.get(id)!;
      // A plain stop shares its point with the line, which is how the badges find free ends.
      if (!stations.has(id)) stations.set(id, { ...station, at: station.interchange ? [] : [p] });
    });
    // A single point in view is no track: its station is still named, but there is no line to follow.
    return runs.filter((r) => r.points.length > 1).map((r) => ({ ...line, ...r }));
  });
  for (const [id, station] of stations) {
    const top = onView(camera.project(model.stationTop(id)));
    if (station.at.length === 0 || model.trip) {
      if (top) station.at = [top];
      else stations.delete(id);
    }
  }
  const legs = (model.trip?.legs ?? []).slice(0, MAX_LEGS).map((leg, i) => {
    const y = model.heightOf(model.legs[i]!);
    const points = leg.points.map(([x, z]) => onView(camera.project([x, y, z]))).filter((p) => p !== null);
    return { ...leg, points };
  });
  const walks = model.schematic.walks.flatMap((walk, i) => {
    const y = model.heightOf(model.walks[i]!);
    const points = walk.points.map(([x, z]) => onView(camera.project([x, y, z]))).filter((p) => p !== null);
    return points.length === walk.points.length ? [{ ...walk, points }] : [];
  });
  return { schematic: { lines, stations, walks }, legs };
}
