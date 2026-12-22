// What the diagram view needs beyond the shared schematic: finding things under a pointer, and
// placing the line badges.
import type { Line } from "@/lib/metro/types";
import type { Pt, Schematic } from "@/lib/metro/schematic";
import type { Box } from "@/lib/metro/schematic-labels";

import type { Area } from "./use-pan-zoom";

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

const distanceToTrack = (at: Pt, points: Pt[]) =>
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
