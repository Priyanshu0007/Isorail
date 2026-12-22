// What the diagram and its 3D model need beyond the shared schematic: finding things under a
// pointer, and placing the names and line badges.
import type { Pt, Schematic, SchematicLeg } from "@/lib/metro/schematic";
import { placeLabels, type Box, type Label, type LabelRequest, type View } from "@/lib/metro/schematic-labels";
import { journeyStations } from "@/lib/metro/journey-parts";
import type { Area, Journey, Line, NetworkResponse } from "@/lib/metro/types";
import type { TextMeasurer } from "@/lib/text-measurer";

import type { Insets } from "./use-pan-zoom";

export const TEXT_PX = 13;
/** From this zoom there is room to name, and to tap, every station. */
const NAME_ALL_K = 22;
/** A network this small has room for every name however far out the view is. */
const SMALL_NETWORK = 30;

export const isSmall = (network: NetworkResponse) => network.stations.length <= SMALL_NETWORK;

/** Whether stops between the interchanges and ends can be named, and tapped, at `k` pixels per unit. */
export const namesStops = (network: NetworkResponse, k: number) => k >= NAME_ALL_K || isSmall(network);
/** The track's width in pixels at a zoom. */
export const strokeAt = (k: number) => Math.min(14, Math.max(3.5, k * 0.28));

/** Desktop has the panel on one side; a phone splits its spare width between both. */
export function freeInsets(padding: Partial<Insets>, phoneSides = { left: 84, right: 112 }): Insets {
  const free = { top: 0, right: 0, bottom: 0, left: 0, ...padding };
  return window.innerWidth >= 768 ? free : { ...free, ...phoneSides };
}

export function areaOf(points: Pt[]): Area {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  return { x1: Math.min(...xs), x2: Math.max(...xs), y1: Math.min(...ys), y2: Math.max(...ys) };
}

function distanceToSection([px, py]: Pt, [ax, ay]: Pt, [bx, by]: Pt): number {
  const [dx, dy] = [bx - ax, by - ay];
  const length = dx * dx + dy * dy;
  const t = length === 0 ? 0 : Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / length));
  return Math.hypot(px - ax - dx * t, py - ay - dy * t);
}

export const distanceToTrack = (at: Pt, points: Pt[]) =>
  points.reduce((min, p, i) => (i === 0 ? min : Math.min(min, distanceToSection(at, points[i - 1]!, p))), Infinity);

/** The closest station within `reach`; plain stops, which sit close together, can have a shorter one. */
export function nearestStation(schematic: Schematic, at: Pt, reach: number, plainReach = reach): string | null {
  let best: { id: string; d: number } | null = null;
  for (const s of schematic.stations.values()) {
    const d = distanceToSection(at, s.at[0]!, s.at.at(-1)!);
    if (d < (s.interchange ? reach : plainReach) && (!best || d < best.d)) best = { id: s.id, d };
  }
  return best?.id ?? null;
}

export function nearestLine(schematic: Schematic, at: Pt, reach: number): string | null {
  let best: { id: string; d: number } | null = null;
  for (const line of schematic.lines) {
    const d = distanceToTrack(at, line.points);
    if (d < reach && (!best || d < best.d)) best = { id: line.id, d };
  }
  return best?.id ?? null;
}

export interface BadgeSpot {
  key: string;
  lineId: string;
  at: Pt;
}

const [BADGE_W, BADGE_H] = [28, 20];

/** The area a badge covers at `k` pixels per unit. */
export const badgeBox = ({ at: [x, y] }: BadgeSpot, k: number): Box => ({
  x1: x - BADGE_W / 2 / k,
  x2: x + BADGE_W / 2 / k,
  y1: y - BADGE_H / 2 / k,
  y2: y + BADGE_H / 2 / k,
});

/**
 * Where each line's code goes, so no line is known by its colour alone: just past its ends, and
 * between two stations wherever the gap is wide enough at this zoom.
 */
export function badgeSpots(schematic: Schematic, lines: Line[], k: number): BadgeSpot[] {
  const spots: BadgeSpot[] = [];
  const codeOf = new Map(lines.map((l) => [l.id, l.code]));
  for (const line of schematic.lines) {
    const { points } = line;
    const code = codeOf.get(line.id);
    const others = schematic.lines.filter((l) => codeOf.get(l.id) !== code);
    const add = (key: string, at: Pt) => {
      const taken = spots.some((s) => {
        const [dx, dy] = [Math.abs(s.at[0] - at[0]) * k, Math.abs(s.at[1] - at[1]) * k];
        return codeOf.get(s.lineId) === code ? Math.hypot(dx, dy) < 240 : dx < BADGE_W + 6 && dy < BADGE_H + 6;
      });
      const crossed = others.some((l) => distanceToTrack(at, l.points) * k < 20);
      if (!taken && !crossed) spots.push({ key: `${line.id}:${key}`, lineId: line.id, at });
    };

    // Past an interchange the badge would sit among the other lines, so only free ends get one.
    const free = (end: Pt) =>
      [...schematic.stations.values()].some((s) => !s.interchange && s.at.some((p) => p === end));
    const ends = [[points[0]!, points[1]!] as const, [points.at(-1)!, points.at(-2)!] as const].filter(
      ([end], i) => free(end) && !(i === 1 && line.closes),
    );
    ends.forEach(([end, inner], i) => {
      const length = Math.hypot(end[0] - inner[0], end[1] - inner[1]);
      const [dx, dy] = [(end[0] - inner[0]) / length, (end[1] - inner[1]) / length];
      const out = (Math.abs(dx) * BADGE_W + Math.abs(dy) * BADGE_H) / 2 + 9;
      add(`end${i}`, [end[0] + (dx * out) / k, end[1] + (dy * out) / k]);
    });

    const stops = [...line.indexOf.values()].sort((a, b) => a - b);
    for (let i = 1; i < stops.length; i++) {
      // Only straight gaps: a badge in a bend sits off the line.
      if (stops[i]! - stops[i - 1]! !== 1) continue;
      const [a, b] = [points[stops[i - 1]!]!, points[stops[i]!]!];
      const [dx, dy] = [Math.abs(b[0] - a[0]) * k, Math.abs(b[1] - a[1]) * k];
      if (dx > BADGE_W + 12 || dy > BADGE_H + 12) add(`${i}`, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
    }
  }
  return spots;
}

/** The stations ringed in full ink: a trip's ends and changes, or the places to change. */
export function strongStations(schematic: Schematic, trip: Journey | null, focus: Line | undefined): Set<string> {
  if (trip) return journeyStations(trip).nodes;
  const on = focus && new Set(focus.stationIds);
  return new Set([...schematic.stations.values()].filter((s) => s.interchange && (!on || on.has(s.id))).map((s) => s.id));
}

interface NameStations {
  schematic: Schematic;
  network: NetworkResponse;
  journey: Journey | null;
  legs: SchematicLeg[] | null;
  focusId: string | null;
  toId: string | null;
  badges: BadgeSpot[];
  /** Other things names keep off. */
  blocked?: Box[];
  measure: TextMeasurer;
  /** The area names may use. */
  view: View;
  /** The size of a pixel in the schematic's units: 1 for one that is already in pixels. */
  px: number;
  /** The zoom, which decides who is named. */
  k: number;
  /** Around a trip, name only the places to change. */
  quiet?: boolean;
}

/** Names as many stations as fit, the most useful first. */
export function nameStations(options: NameStations): Label[] {
  const { schematic, network, journey, legs, focusId, toId, badges, measure, view, px, k, quiet } = options;
  const { all: trip, nodes: changes } = journey && legs ? journeyStations(journey) : { all: null, nodes: null };
  const onLine = focusId ? new Set(network.lines.find((l) => l.id === focusId)?.stationIds) : null;

  const requests = network.stations.flatMap((s): LabelRequest[] => {
    const station = schematic.stations.get(s.id);
    if (!station) return [];
    const { interchange, terminus } = station;
    const rank = (): number | null => {
      if (trip && journey) {
        if (s.id === journey.fromStationId || s.id === journey.toStationId) return 0;
        if (changes!.has(s.id)) return 1;
        if (trip.has(s.id)) return 2;
        if (quiet) return interchange ? 3 : null;
      } else if (onLine) {
        // The line's ends and changes first, then as many stops as fit.
        return onLine.has(s.id) ? (interchange || terminus ? 2 : 3) : null;
      }
      return interchange ? 3 : terminus ? 4 : namesStops(network, k) ? 5 : null;
    };
    const r = rank();
    return r === null ? [] : [{ id: s.id, name: s.name, rank: r, insist: r === 2 || (interchange && !trip && k >= 10) }];
  });

  const pin = toId ? schematic.stations.get(toId)?.at[0] : undefined;
  const blocked = [...badges.map((b) => badgeBox(b, 1 / px)), ...(options.blocked ?? [])];
  if (pin) blocked.push({ x1: pin[0] - 14 * px, x2: pin[0] + 14 * px, y1: pin[1] - 38 * px, y2: pin[1] });
  return placeLabels(schematic, legs ?? [], requests, view, TEXT_PX * px, (strokeAt(k) + 5) * px, measure, blocked);
}
