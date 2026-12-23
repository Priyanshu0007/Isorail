"use client";

import { useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from "react";

import { LineBadge } from "@/components/LineBadge";
import { faded, SchematicStops, TripLegs, WalkLinks } from "@/components/SchematicTrack";
import { cx } from "@/lib/cx";
import { linesOf } from "@/lib/format";
import { journeyStations, routeKey as keyOf } from "@/lib/metro/journey-parts";
import { buildSchematic, pathOf, schematicLegs, type Pt } from "@/lib/metro/schematic";
import { placeLabels, type LabelRequest, type View } from "@/lib/metro/schematic-labels";
import type { Diagram, Journey, Line, Station, WalkLink } from "@/lib/metro/types";
import { useTextMeasurer } from "@/lib/text-measurer";


interface SchematicMapProps {
  /** What riders call the network: "Jaipur Metro". */
  metro: string;
  diagram: Diagram;
  lines: Line[];
  walks: WalkLink[];
  linesById: Map<string, Line>;
  stationsById: Map<string, Station>;
  journey: Journey;
  onPick: (stationId: string) => void;
}

const CAMERA_MS = 650;
const viewBox = (v: View) => `${v.x} ${v.y} ${v.w} ${v.h}`;
const clamp = (min: number, v: number, max: number) => Math.min(max, Math.max(min, v));

/** Frames the trip in a box of this size, leaving room for the names around it. */
function frame(points: Pt[], width: number, height: number): { view: View; scale: number } {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const [x1, x2, y1, y2] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const roomy = width >= 640;
  const [padX, padY] = roomy ? [130, 90] : [72, 48];
  const scale = clamp(
    6,
    Math.min((width - 2 * padX) / Math.max(x2 - x1, 1), (height - 2 * padY) / Math.max(y2 - y1, 1)),
    roomy ? 58 : 36,
  );
  const [w, h] = [width / scale, height / scale];
  return { view: { x: (x1 + x2) / 2 - w / 2, y: (y1 + y2) / 2 - h / 2, w, h }, scale };
}

/** The whole network as a diagram, zoomed to the chosen trip, with everything else faded back. */
export function SchematicMap({ metro, diagram, lines, walks, linesById, stationsById, journey, onPick }: SchematicMapProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const displayRef = useRef<SVGGElement>(null);
  const cameraRef = useRef<View | null>(null);
  const [size, setSize] = useState<{ width: number; height: number; beside: boolean } | null>(null);
  // Names are placed by their real width.
  const measure = useTextMeasurer(boxRef, displayRef);
  const [settledOn, setSettledOn] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);

  const schematic = useMemo(() => buildSchematic({ lines, walks, diagram }), [lines, walks, diagram]);
  const legs = useMemo(() => schematicLegs(schematic, journey), [schematic, journey]);
  // The live answer often repeats the example's route; only a different route redraws.
  const routeKey = keyOf(journey);

  // Before the box is measured (and in the server's HTML) assume a phone.
  const { view, scale } = useMemo(
    () => frame(legs.flatMap((l) => l.points), size?.width ?? 390, size?.height ?? 400),
    [legs, size],
  );
  const target = viewBox(view);
  const [firstBox] = useState(target);

  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const measure = () =>
      setSize({
        width: box.clientWidth,
        height: box.clientHeight,
        // Next to the text rather than under it, where its left edge fades out.
        beside: window.matchMedia("(min-width: 64rem)").matches,
      });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  // Glide the camera to a new trip; jump when only the box changed size.
  const routeRef = useRef(routeKey);
  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!svg || !size) return;
    const from = cameraRef.current;
    const moved = routeRef.current !== routeKey;
    routeRef.current = routeKey;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const show = (v: View) => {
      cameraRef.current = v;
      svg.setAttribute("viewBox", viewBox(v));
    };
    const startedAt = performance.now();
    const duration = from && moved && !still ? CAMERA_MS : 0;
    const step = (now: number) => {
      const t = duration === 0 ? 1 : clamp(0, (now - startedAt) / duration, 1);
      const e = 1 - (1 - t) ** 4;
      const mix = (a: number, b: number) => a + (b - a) * e;
      show(
        from && t < 1
          ? { x: mix(from.x, view.x), y: mix(from.y, view.y), w: mix(from.w, view.w), h: mix(from.h, view.h) }
          : view,
      );
      if (t < 1) id = requestAnimationFrame(step);
      else setSettledOn(target);
    };
    if (duration === 0) show(view);
    let id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [view, target, size, routeKey]);

  // Everything below is sized in pixels, then converted to diagram units.
  const px = 1 / scale;
  const stroke = clamp(5, scale * 0.3, 16) * px;
  const type = (size && size.width >= 640 ? 15.5 : 13) * px;

  const { all: onTrip, nodes } = useMemo(() => journeyStations(journey), [journey]);

  const labels = useMemo(() => {
    if (!size || !measure) return [];
    const requests: LabelRequest[] = [...schematic.stations.values()].flatMap((s) => {
      const isEnd = s.id === journey.fromStationId || s.id === journey.toStationId;
      const rank = isEnd ? 0 : nodes.has(s.id) ? 1 : onTrip.has(s.id) ? 2 : s.interchange ? 3 : s.terminus ? 4 : 5;
      if (rank === 5 && scale < 26) return [];
      return [{ id: s.id, name: stationsById.get(s.id)?.name ?? s.id, rank }];
    });
    // Names keep off the faded edges.
    const [left, edge] = [size.beside ? 60 * px : 8 * px, 8 * px];
    const inner = { x: view.x + left, y: view.y + 2 * edge, w: view.w - left - edge, h: view.h - 4 * edge };
    return placeLabels(schematic, legs, requests, inner, type, stroke * 1.1 + type * 0.3, measure);
  }, [size, measure, schematic, legs, journey, nodes, onTrip, stationsById, view, scale, px, type, stroke]);

  const nearest = (e: { clientX: number; clientY: number }, reach: number): string | null => {
    const matrix = svgRef.current?.getScreenCTM();
    if (!matrix) return null;
    const at = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
    let best: { id: string; d: number } | null = null;
    for (const s of schematic.stations.values()) {
      const d = Math.min(...s.at.map(([x, y]) => Math.hypot(x - at.x, y - at.y)));
      if (d < reach * px && (!best || d < best.d)) best = { id: s.id, d };
    }
    return best?.id ?? null;
  };

  const nameOf = (id: string) => stationsById.get(id)?.name ?? id;
  const hover = hoverId ? schematic.stations.get(hoverId) : undefined;
  const hoverStation = hoverId ? stationsById.get(hoverId) : undefined;
  const settled = settledOn === target;
  const hoverTop = hover ? (hover.at[0]![1] - view.y) * scale : 0;
  const tipBelow = hoverTop < 90;

  return (
    <div
      ref={boxRef}
      className="absolute inset-0 overflow-hidden mask-y-from-[calc(100%-1.5rem)] mask-y-to-100% lg:mask-y-from-100% lg:mask-l-from-[calc(100%-4rem)] lg:mask-l-to-100%"
    >
      <svg
        ref={svgRef}
        viewBox={firstBox}
        role="img"
        aria-label={`Diagram of the ${metro} with the route from ${nameOf(journey.fromStationId)} to ${nameOf(journey.toStationId)} highlighted`}
        className="size-full"
        style={{ cursor: hoverId ? "pointer" : undefined }}
        onPointerMove={(e: PointerEvent) => {
          if (e.pointerType === "mouse") setHoverId(nearest(e, 16));
        }}
        onPointerLeave={() => setHoverId(null)}
        onClick={(e) => {
          const id = nearest(e, 26);
          setHoverId(null);
          if (id) onPick(id);
        }}
      >
        <g fill="none" strokeLinejoin="round" strokeLinecap="round" strokeWidth={stroke}>
          {schematic.lines.map((line) => (
            <path
              key={line.id}
              d={pathOf(line.points)}
              style={{ stroke: faded(line.color, "var(--surface)") }}
            />
          ))}
        </g>

        <WalkLinks schematic={schematic} stroke={stroke} ground="var(--surface)" />
        <TripLegs key={routeKey} legs={legs} stroke={stroke} />
        <SchematicStops schematic={schematic} strong={nodes} stroke={stroke} ground="var(--surface)" />
        {hover && (
          <circle
            cx={hover.at[0]![0]}
            cy={hover.at[0]![1]}
            r={stroke * 1.25}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={stroke * 0.3}
          />
        )}

        <g ref={displayRef} className="font-display" />
        <g
          aria-hidden="true"
          fontSize={type}
          className="transition-opacity duration-200"
          style={{ opacity: settled ? 1 : 0 }}
        >
          {labels.map((label) => (
            <text
              key={label.id}
              textAnchor={label.anchor}
              className={label.rank <= 1 ? "fill-ink font-display font-semibold" : label.rank === 2 ? "fill-ink" : "fill-ink-3"}
              stroke="var(--surface)"
              strokeWidth={type * 0.28}
              strokeLinejoin="round"
              paintOrder="stroke"
            >
              {label.lines.map((line, i) => (
                <tspan key={i} x={label.x} y={label.y + i * type * 1.14}>
                  {line}
                </tspan>
              ))}
            </text>
          ))}
        </g>
      </svg>

      {hover && hoverStation && settled && (
        <div
          aria-hidden="true"
          className={cx(
            "pointer-events-none absolute z-10 flex -translate-x-1/2 flex-col gap-1.5 rounded-lg bg-ink px-3 py-2 whitespace-nowrap text-surface",
            !tipBelow && "-translate-y-full",
          )}
          style={{ left: (hover.at[0]![0] - view.x) * scale, top: hoverTop + (tipBelow ? 22 : -22) }}
        >
          <span className="text-[15px] leading-tight font-semibold">{hoverStation.name}</span>
          <span className="flex gap-1">
            {linesOf(hoverStation, linesById).map((line) => (
              <LineBadge key={line.id} line={line} />
            ))}
          </span>
        </div>
      )}
    </div>
  );
}
