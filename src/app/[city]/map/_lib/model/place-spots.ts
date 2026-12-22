// Finds room for the public places on the diagram. It isn't drawn to scale, so each one goes next
// to its station, on the side where it really is, clear of the track and of the others.
import { distanceToTrack, TEXT_PX } from "@/app/[city]/map/_lib/diagram";
import type { Pt, Schematic } from "@/lib/metro/schematic";
import { nameLines, overlaps, type Box, type Label } from "@/lib/metro/schematic-labels";
import type { Place, Station } from "@/lib/metro/types";
import type { TextMeasurer } from "@/lib/text-measurer";

export interface PlaceSpot {
  place: Place;
  at: Pt;
}

const STEP = 0.2;
const ANGLES = 32;

export function placeSpots(schematic: Schematic, stations: Station[], places: Place[], river: Pt[]): PlaceSpot[] {
  const stationsById = new Map(stations.map((s) => [s.id, s]));
  const spots: PlaceSpot[] = [];
  const marks = [...schematic.stations.values()].filter((s) => s.interchange).flatMap((s) => s.at);
  const ranked = [...places].sort((a, b) => Number(b.major) - Number(a.major) || a.distanceM - b.distanceM);
  for (const place of ranked) {
    const station = stationsById.get(place.stationId);
    const from = schematic.stations.get(place.stationId)?.at[0];
    if (!station || !from) continue;
    // Which way it really lies, with north at the top like the diagram.
    const east = (place.location.lng - station.location.lng) * Math.cos((station.location.lat * Math.PI) / 180);
    const bearing = Math.atan2(station.location.lat - place.location.lat, east);

    let best: { cost: number; at: Pt } | null = null;
    for (let reach = 0.8; reach <= 3.2; reach += STEP) {
      for (let i = 0; i < ANGLES; i++) {
        const turn = (i / ANGLES) * Math.PI * 2;
        const at: Pt = [from[0] + Math.cos(bearing + turn) * reach, from[1] + Math.sin(bearing + turn) * reach];
        // A little further off, or a little off its bearing: about as good as each other.
        const cost = reach + (Math.min(turn, Math.PI * 2 - turn) / Math.PI) * 2.4;
        if (best && cost >= best.cost) continue;
        const room = place.major ? 0.95 : 0.78;
        if (schematic.lines.some((l) => distanceToTrack(at, l.points) < room)) continue;
        if (distanceToTrack(at, river) < 1.15) continue;
        // The places to change have wide marks, which a building in front would hide.
        if (marks.some((m) => Math.hypot(m[0] - at[0], m[1] - at[1]) < 1.3)) continue;
        if (spots.some((s) => Math.hypot(s.at[0] - at[0], s.at[1] - at[1]) < (s.place.major || place.major ? 1.7 : 1.3))) continue;
        best = { cost, at };
      }
    }
    if (best) spots.push({ place, at: best.at });
  }
  return spots;
}

/** A public place in the view: the middle of its base and the area its building covers. */
export interface Standing {
  spot: PlaceSpot;
  base: Pt;
  box: Box;
}

/** A place's name and, in pixels from the middle of its base, where it goes. */
export interface PlaceName {
  spot: PlaceSpot;
  lines: string[];
  anchor: "start" | "middle" | "end";
  dx: number;
  dy: number;
  area: Box;
}

const LEADING = TEXT_PX * 1.14;

/** The areas station names cover. */
export const labelAreas = (labels: Label[], measure: TextMeasurer): Box[] =>
  labels.map(({ lines, x, y, anchor, rank }) => {
    const width = Math.max(...lines.map((l) => measure(l, rank <= 1))) * TEXT_PX;
    const left = anchor === "start" ? x : anchor === "end" ? x - width : x - width / 2;
    return { x1: left - 4, x2: left + width + 4, y1: y - TEXT_PX, y2: y + (lines.length - 1) * LEADING + 5 };
  });

/** Names the places that have room, beside their buildings and off the track. */
export function namePlaces(
  wanted: Standing[],
  around: { standing: Standing[]; taken: Box[]; schematic: Schematic; stroke: number },
  measure: TextMeasurer,
): PlaceName[] {
  const { standing, schematic, stroke } = around;
  const taken = [...around.taken];
  /** How much of an area lies on track, from 0 to 1. */
  const onTrack = ({ x1, x2, y1, y2 }: Box) => {
    const near = schematic.lines.filter((l) => distanceToTrack([(x1 + x2) / 2, (y1 + y2) / 2], l.points) < (x2 - x1 + y2 - y1) / 2 + stroke);
    let hits = 0;
    for (let i = 0; i < 15; i++) {
      const p: Pt = [x1 + ((x2 - x1) * (i % 5)) / 4, y1 + ((y2 - y1) * Math.floor(i / 5)) / 2];
      if (near.some((l) => distanceToTrack(p, l.points) < stroke / 2 + 1)) hits++;
    }
    return hits / 15;
  };
  return wanted.flatMap(({ spot, base, box }): PlaceName[] => {
    const lines = nameLines(spot.place.name)[0]!;
    const width = Math.max(...lines.map((l) => measure(l, true))) * TEXT_PX;
    const height = lines.length * LEADING;
    const others = standing.filter((s) => s.spot !== spot).map((s) => s.box);
    const middle = (box.y1 + box.y2 - height) / 2;
    const options = [
      { anchor: "middle", x: base[0], left: base[0] - width / 2, top: box.y2 + 3 },
      { anchor: "start", x: box.x2 + 5, left: box.x2 + 5, top: middle },
      { anchor: "end", x: box.x1 - 5, left: box.x1 - 5 - width, top: middle },
      { anchor: "middle", x: base[0], left: base[0] - width / 2, top: box.y1 - height - 5 },
    ] as const;
    let best: { name: PlaceName; covered: number } | null = null;
    for (const { anchor, x, left, top } of options) {
      const area: Box = { x1: left - 3, x2: left + width + 3, y1: top, y2: top + height };
      if ([...taken, ...others].some((t) => overlaps(t, area))) continue;
      const covered = onTrack(area);
      if (best && covered >= best.covered) continue;
      best = { covered, name: { spot, lines, anchor, dx: x - base[0], dy: top + TEXT_PX * 0.86 - base[1], area } };
    }
    // Only the best known are named even where that means crossing a line.
    if (!best || best.covered > (spot.place.major ? 0.5 : 0)) return [];
    taken.push(best.name.area);
    return [best.name];
  });
}
