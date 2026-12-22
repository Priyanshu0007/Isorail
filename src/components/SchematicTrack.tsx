import { memo } from "react";

import { pathOf, type Schematic, type SchematicLeg, type SchematicStation } from "@/lib/metro/schematic";

// The drawn parts of the line diagram, shared by the landing page and the map. Sizes are in
// diagram units, so the caller divides pixels by its scale.

/** A line's colour mixed back into the ground, for lines that aren't the subject. */
export const faded = (color: string, ground: string) => `color-mix(in srgb, ${color} 26%, ${ground})`;

/** A walk, as dots in the space between two stations. */
const dots = (stroke: number) => ({
  strokeWidth: stroke * 0.42,
  strokeLinecap: "round" as const,
  strokeDasharray: `0 ${stroke * 0.72}`,
});

/** Where riders change by walking to another station. */
export function WalkLinks({ schematic, stroke, ground }: Pick<SchematicStopsProps, "schematic" | "stroke" | "ground">) {
  return (
    <path
      d={schematic.walks.map((w) => pathOf(w.points)).join("")}
      fill="none"
      {...dots(stroke)}
      style={{ stroke: `color-mix(in srgb, var(--ink) 52%, ${ground})` }}
    />
  );
}

/** The chosen trip, drawing itself leg by leg in travel order. Give it a `key` per route. */
export const TripLegs = memo(function TripLegs({ legs, stroke }: { legs: SchematicLeg[]; stroke: number }) {
  const total = legs.reduce((sum, l) => sum + l.length, 0);
  return (
    <g fill="none" strokeLinejoin="round" strokeWidth={stroke}>
      {legs.map((leg, i) => {
        const before = legs.slice(0, i).reduce((sum, l) => sum + l.length, 0);
        if (leg.lineId === null) {
          return (
            <path
              key={i}
              d={pathOf(leg.points)}
              className="trip-walk"
              {...dots(stroke)}
              style={{ stroke: "var(--ink)", animationDelay: `${250 + (before / total) * 1100}ms` }}
            />
          );
        }
        return (
          <path
            key={i}
            d={pathOf(leg.points)}
            pathLength={1}
            className="trip-leg"
            style={{
              stroke: leg.color,
              animationDuration: `${(leg.length / total) * 1100}ms`,
              animationDelay: `${250 + (before / total) * 1100}ms`,
            }}
          />
        );
      })}
    </g>
  );
});

/** A dot, or a capsule where parallel lines share the station. */
const mark = ({ at }: SchematicStation) => {
  const [a, b] = [at[0]!, at.at(-1)!];
  return `M${a[0]} ${a[1]}L${b[0]} ${b[1] + 0.0001}`;
};

interface SchematicStopsProps {
  schematic: Schematic;
  /** Stations ringed in full ink. Other interchanges get a faint ring, the rest a plain dot. */
  strong: Set<string>;
  stroke: number;
  ground: string;
}

/** Every station. Each kind is one path, so zooming only has to change its width. */
export const SchematicStops = memo(function SchematicStops({ schematic, strong, stroke, ground }: SchematicStopsProps) {
  const paths = { strong: "", faint: "", plain: "" };
  for (const s of schematic.stations.values()) paths[strong.has(s.id) ? "strong" : s.interchange ? "faint" : "plain"] += mark(s);
  return (
    <g fill="none" strokeLinecap="round">
      <path d={paths.plain} strokeWidth={stroke * 0.54} stroke="var(--surface)" />
      <path
        d={paths.faint}
        strokeWidth={stroke * 1.95}
        style={{ stroke: `color-mix(in srgb, var(--ink) 38%, ${ground})` }}
      />
      <path d={paths.strong} strokeWidth={stroke * 1.95} stroke="var(--ink)" />
      <path d={paths.faint + paths.strong} strokeWidth={stroke * 1.3} stroke="var(--surface)" />
    </g>
  );
});
