// The network as a diagram. Interchanges, ends and bends are placed by hand on a
// grid of horizontals, verticals and 45° diagonals; every other station is spaced
// evenly along its line, so the diagram always holds the whole network.
import { runningOrder } from "@/lib/metro/running-order";
import { journeyParts } from "@/lib/metro/journey-parts";
import type { Journey, Line, WalkLink } from "@/lib/metro/types";

export type Pt = [x: number, y: number];
type Stop = [stationId: string, x: number, y: number];

/** Each line in running order: `[x, y]` is a bend, `[id, x, y]` a station. */
const LAYOUT: Record<string, (Pt | Stop)[]> = {
  red: [
    ["shaheed-sthal", 41, 9], ["welcome", 30, 9], ["kashmere-gate", 22, 9], ["inderlok", 16.5, 9], [15, 9],
    ["netaji-subhash-place", 13, 7], ["madhuban-chowk", 11, 5], ["rithala", 8, 2],
  ],
  yellow: [
    ["samaypur-badli", 12, 0], ["haiderpur-badli-mor", 14, 2], ["azadpur", 17, 5], [19, 7], [21, 7], [22, 8],
    ["kashmere-gate", 22, 9], ["new-delhi", 22, 12], ["rajiv-chowk", 22, 14], ["central-secretariat", 22, 17],
    ["dilli-haat-ina", 22, 21], ["hauz-khas", 22, 25], [22, 27], [18, 31], ["sikanderpur", 13, 31], [10, 31], [9, 32],
    ["millennium-city-centre-gurugram", 9, 34.5],
  ],
  blue: [
    ["dwarka-sector-21", 3, 24], [-1, 20], ["dwarka-kakrola", -1, 16], [-1, 15], [1, 13], ["janakpuri-west", 4, 13],
    ["rajouri-garden", 10, 13], ["kirti-nagar", 15, 13], [20.2, 13], [21.2, 14], ["rajiv-chowk", 22, 14],
    ["mandi-house", 25, 14], ["yamuna-bank", 29, 14], [30, 14], ["mayur-vihar-i", 33, 17], [38, 22],
    ["botanical-garden", 38, 25], [38, 26], [39, 27], [41, 27], [42, 26], ["noida-electronic-city", 42, 18],
  ],
  "blue-vaishali": [
    ["yamuna-bank", 29, 14], [31, 12], ["karkarduma", 32.8, 12], ["anand-vihar-isbt", 34.5, 12], ["vaishali", 38.5, 12],
  ],
  green: [
    ["kirti-nagar", 15, 13], [15, 12.4], [13.6, 11], ["ashok-park-main", 13, 11], ["punjabi-bagh-west", 10, 11],
    [6, 11], [4, 9], ["brig-hoshiar-singh", -4, 9],
  ],
  "green-branch": [["inderlok", 16.5, 9], [16.5, 9.6], [15.1, 11], ["ashok-park-main", 13, 11]],
  violet: [
    ["kashmere-gate", 22, 9], [25, 12], ["mandi-house", 25, 14], ["central-secretariat", 22, 17], [25, 20],
    ["lajpat-nagar", 25, 21], [25, 23], ["kalkaji-mandir", 27, 25], [28, 26], ["raja-nahar-singh", 28, 39],
  ],
  pink: [
    ["yamuna-vihar", 28.4, 4.9], [25.5, 2], ["majlis-park", 18, 2], [17.6, 2], [17, 2.6], ["azadpur", 17, 5],
    [17, 5.6], [15.6, 7], ["netaji-subhash-place", 13, 7], [11, 7], [10, 8], ["punjabi-bagh-west", 10, 11],
    ["rajouri-garden", 10, 13], [10, 17], [14, 21], ["dilli-haat-ina", 22, 21], ["lajpat-nagar", 25, 21], [29, 21],
    ["mayur-vihar-i", 33, 17], [35.8, 14.2], [35.8, 13.1], [35.05, 12.35],
    // Pink and Blue run side by side between these two.
    ["anand-vihar-isbt", 34.5, 12.35], ["karkarduma", 32.8, 12.35], [32.4, 12.35], [30, 9.95], ["welcome", 30, 9],
    ["maujpur-babarpur", 30, 6],
  ],
  "pink-extension": [["maujpur-babarpur", 30, 6], ["shiv-vihar", 30, 3]],
  magenta: [
    ["krishna-park-extension", 4, 11.5], ["janakpuri-west", 4, 13], [4, 15], [14, 25], ["hauz-khas", 22, 25],
    ["kalkaji-mandir", 27, 25], ["botanical-garden", 38, 25],
  ],
  "magenta-extension": [
    ["majlis-park", 18, 2], ["haiderpur-badli-mor", 14, 2], ["madhuban-chowk", 11, 5], ["deepali-chowk", 10, 6],
  ],
  grey: [["dwarka-kakrola", -1, 16], ["dhansa-bus-stand", -5, 16]],
  "airport-express": [
    ["new-delhi", 22, 12], [10, 24], ["dwarka-sector-21", 3, 24], ["yashobhoomi-dwarka-sector-25", 0, 24],
  ],
  "rapid-metro": [
    ["sector-55-56", 13, 37], ["sikanderpur", 13, 31],
    // A one-way loop: up the left side, over the top and back down to Phase 2.
    ["phase-2", 13, 29.6], [11.4, 28], ["belvedere-towers", 11.4, 27.4], [11.4, 26.2], ["cyber-city", 12.4, 26.2],
    ["moulsari-avenue", 13.6, 26.2], [14.6, 26.2], ["phase-3", 14.6, 27.4], [14.6, 28], ["phase-2", 13, 29.6],
  ],
  // Starts level with Sector 52 on the Blue line, a walk away.
  aqua: [
    ["noida-sector-51", 43.9, 24.78], [43.9, 34], [45.9, 36], [46.5, 36], ["depot-station", 49, 33.5],
  ],
};

const BEND = 0.9;

export interface SchematicLine {
  id: string;
  color: string;
  points: Pt[];
  /** Where each station falls in `points`; the first time, for one a loop comes back to. */
  indexOf: Map<string, number>;
  /** The last station of a loop and the one it comes back to, at the end of `points`. */
  closes?: { from: string; to: string };
}

export interface SchematicStation {
  id: string;
  /** Two points where parallel lines share the station, otherwise one. */
  at: Pt[];
  interchange: boolean;
  terminus: boolean;
}

/** Two stations with a walk between them. */
export interface SchematicWalk {
  stationIds: [string, string];
  points: Pt[];
}

export interface Schematic {
  lines: SchematicLine[];
  stations: Map<string, SchematicStation>;
  walks: SchematicWalk[];
}

export interface SchematicSource {
  lines: Pick<Line, "id" | "color" | "stationIds" | "isLoop" | "loopsBackTo">[];
  walks: Pick<WalkLink, "fromStationId" | "toStationId">[];
}

const dist = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const isStop = (p: Pt | Stop): p is Stop => p.length === 3;

/** Splits the layout at its placed stations and rounds the bends in between. */
function roundedStretches(layout: (Pt | Stop)[]): { from: string; to: string; points: Pt[] }[] {
  const at = layout.map((p): Pt => (isStop(p) ? [p[1], p[2]] : p));
  const stretches: { from: string; to: string; points: Pt[] }[] = [];
  let from = layout[0]![0] as string;
  let points: Pt[] = [at[0]!];
  for (let i = 1; i < layout.length; i++) {
    const node = layout[i]!;
    const here = at[i]!;
    if (isStop(node)) {
      points.push(here);
      stretches.push({ from, to: node[0], points });
      from = node[0];
      points = [here];
      continue;
    }
    const before = at[i - 1]!;
    const after = at[i + 1]!;
    const r = Math.min(BEND, dist(before, here) / 2, dist(here, after) / 2);
    const start = lerp(here, before, r / dist(before, here));
    const end = lerp(here, after, r / dist(here, after));
    for (let s = 0; s <= 6; s++) points.push(lerp(lerp(start, here, s / 6), lerp(here, end, s / 6), s / 6));
  }
  return stretches;
}

export function buildSchematic({ lines, walks }: SchematicSource): Schematic {
  const drawn: SchematicLine[] = [];
  const stations = new Map<string, SchematicStation>();
  const linesAt = new Map<string, number>();

  for (const line of lines) {
    const layout = LAYOUT[line.id];
    if (!layout) throw new Error(`The schematic has no layout for line "${line.id}"`);
    const points: Pt[] = [];
    const indexOf = new Map<string, number>();
    const mark = (id: string, p: Pt) => {
      points.push(p);
      if (!indexOf.has(id)) indexOf.set(id, points.length - 1);
    };
    const order = runningOrder(line);

    for (const { from, to, points: path } of roundedStretches(layout)) {
      const a = order.indexOf(from);
      const b = order.indexOf(to, a + 1);
      if (a < 0 || b < 0) throw new Error(`The schematic's ${line.id} line places ${from} and ${to} out of order`);
      if (!indexOf.has(from)) mark(from, path[0]!);

      const between = order.slice(a + 1, b);
      const total = path.slice(1).reduce((sum, p, i) => sum + dist(path[i]!, p), 0);
      let walked = 0;
      let next = 0;
      for (let i = 1; i < path.length; i++) {
        const p = path[i - 1]!;
        const q = path[i]!;
        const d = dist(p, q);
        while (next < between.length) {
          const target = (total * (next + 1)) / (between.length + 1);
          if (target > walked + d) break;
          mark(between[next]!, lerp(p, q, d === 0 ? 0 : (target - walked) / d));
          next++;
        }
        walked += d;
        if (i < path.length - 1) points.push(q);
      }
      mark(to, path.at(-1)!);
    }

    const missing = line.stationIds.filter((id) => !indexOf.has(id));
    if (missing.length > 0) throw new Error(`The schematic's ${line.id} line is missing ${missing.join(", ")}`);
    const loops = order.length > line.stationIds.length;
    const closes = loops ? { from: order.at(-2)!, to: order.at(-1)! } : undefined;
    drawn.push({ id: line.id, color: line.color, points, indexOf, closes });

    for (const [id, index] of indexOf) {
      const p = points[index]!;
      const station = stations.get(id) ?? { id, at: [], interchange: false, terminus: false };
      if (!station.at.some((q) => dist(p, q) < 0.01)) station.at.push(p);
      linesAt.set(id, (linesAt.get(id) ?? 0) + 1);
      station.interchange = linesAt.get(id)! > 1;
      station.terminus ||= id === line.stationIds[0] || id === line.stationIds.at(-1);
      stations.set(id, station);
    }
  }
  const walked = walks.map(({ fromStationId, toStationId }): SchematicWalk => {
    const ends = [stations.get(fromStationId)!, stations.get(toStationId)!];
    for (const station of ends) station.interchange = true;
    return { stationIds: [fromStationId, toStationId], points: ends.map((s) => s.at[0]!) };
  });
  return { lines: drawn, stations, walks: walked };
}

/** One train or walk of a trip. */
export interface SchematicLeg {
  /** Null for a walk. */
  lineId: string | null;
  stationIds: string[];
  color: string;
  points: Pt[];
  length: number;
}

/** The track between two stations of a line, in travel order, or null if it isn't on the line. */
function trackBetween(line: SchematicLine, a: string, b: string): Pt[] | null {
  const from = line.indexOf.get(a);
  const to =
    line.closes?.from === a && line.closes.to === b ? line.points.length - 1 : line.indexOf.get(b);
  if (from === undefined || to === undefined) return null;
  return from <= to ? line.points.slice(from, to + 1) : line.points.slice(to, from + 1).toReversed();
}

/** The chosen trip as paths in travel order. */
export function schematicLegs(schematic: Schematic, journey: Journey): SchematicLeg[] {
  return journeyParts(journey).map((leg) => {
    const line = leg.kind === "ride" ? schematic.lines.find((l) => l.id === leg.lineId) : undefined;
    // Station by station, since a trip round a loop can't be read off its two ends.
    const sections = leg.stationIds
      .slice(1)
      .map((id, i) => (line ? trackBetween(line, leg.stationIds[i]!, id) : null));
    const points = sections.every((s) => s !== null)
      ? sections.flatMap((s, i) => (i === 0 ? s : s.slice(1)))
      : // A walk has no track, and DMRC can report one leg across a line and its branch: join the stations.
        leg.stationIds.flatMap((id) => schematic.stations.get(id)?.at.slice(0, 1) ?? []);
    const length = points.slice(1).reduce((sum, p, i) => sum + dist(points[i]!, p), 0);
    const lineId = leg.kind === "ride" ? leg.lineId : null;
    return { lineId, stationIds: leg.stationIds, color: line?.color ?? "currentColor", points, length };
  });
}

export const pathOf = (points: Pt[]) =>
  points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${+x.toFixed(3)} ${+y.toFixed(3)}`).join("");
