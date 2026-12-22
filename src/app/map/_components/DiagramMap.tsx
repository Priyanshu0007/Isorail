"use client";

import type { PaddingOptions } from "maplibre-gl";
import { memo, useEffect, useMemo, useRef, useState } from "react";

import { areaOf, badgeBox, badgeSpots, nearestLine, nearestStation } from "@/app/map/_lib/diagram";
import { usePanZoom, type Insets } from "@/app/map/_lib/use-pan-zoom";
import { LineBadge } from "@/components/LineBadge";
import { faded, SchematicStops, TripLegs } from "@/components/SchematicTrack";
import { cx } from "@/lib/cx";
import { buildSchematic, pathOf, schematicLegs, type Pt, type Schematic } from "@/lib/metro/schematic";
import { placeLabels, type Label, type LabelRequest } from "@/lib/metro/schematic-labels";
import type { Journey, NetworkResponse } from "@/lib/metro/types";
import { useTextMeasurer, type TextMeasurer } from "@/lib/text-measurer";

import { MapControls } from "./MapControls";
import { MapTooltip, type MapTarget } from "./MapTooltip";
import type { Located } from "./MetroMap";

interface DiagramMapProps {
  network: NetworkResponse;
  journey: Journey | null;
  fromId: string | null;
  toId: string | null;
  selectedId: string | null;
  focusLineId: string | null;
  highlight: MapTarget | null;
  located: Located | null;
  getPadding: () => PaddingOptions;
  onStationClick: (stationId: string) => void;
  onLineClick: (lineId: string) => void;
  onBackgroundClick: () => void;
  onLocate: () => Promise<void>;
}

const GROUND = "var(--diagram)";
const TEXT_PX = 13;
/** From this zoom there is room to name, and to tap, every station. */
const NAME_ALL_K = 22;
/** Central Delhi, where a phone opens: the whole network would be too small to read there. */
const CENTRE = { x1: 15, x2: 30, y1: 9, y2: 25 };
const strokeAt = (k: number) => Math.min(14, Math.max(3.5, k * 0.28));

const sameTarget = (a: MapTarget | null, b: MapTarget | null) => a?.kind === b?.kind && a?.id === b?.id;

/** The network as a line diagram you can move around in: the street map's other view. */
export function DiagramMap(props: DiagramMapProps) {
  const { network, journey, fromId, toId, selectedId, focusLineId, highlight, located } = props;
  const boxRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<{ target: MapTarget; x: number; y: number } | null>(null);
  const measure = useTextMeasurer(boxRef, boxRef);

  const schematic = useMemo(() => buildSchematic(network.lines), [network]);
  const bounds = useMemo(() => areaOf(schematic.lines.flatMap((l) => l.points)), [schematic]);
  const stationsById = useMemo(() => new Map(network.stations.map((s) => [s.id, s])), [network]);
  const linesById = useMemo(() => new Map(network.lines.map((l) => [l.id, l])), [network]);
  const legs = useMemo(
    () => (journey && journey.legs.length > 0 ? schematicLegs(schematic, journey) : null),
    [schematic, journey],
  );

  const targetAt = (at: { x: number; y: number }, reach: number): MapTarget | null => {
    if (!camera) return null;
    const p: Pt = [(at.x - camera.x) / camera.k, (at.y - camera.y) / camera.k];
    // Zoomed out, the stops almost touch: leave room between them to pick the line itself.
    const plain = camera.k < NAME_ALL_K ? Math.min(reach / camera.k, 0.3) : reach / camera.k;
    const stationId = nearestStation(schematic, p, reach / camera.k, plain);
    if (stationId) return { kind: "station", id: stationId };
    // A planned route owns the map: the faded lines behind it stay quiet.
    const lineId = journey ? null : nearestLine(schematic, p, (reach * 0.7) / camera.k);
    return lineId ? { kind: "line", id: lineId } : null;
  };

  const { camera, size, frame, zoomBy } = usePanZoom(boxRef, {
    bounds,
    minK: 5,
    maxK: 72,
    onTap: (at, pointerType) => {
      const target = targetAt(at, pointerType === "mouse" ? 14 : 24);
      if (target?.kind === "station") props.onStationClick(target.id);
      else if (target?.kind === "line") props.onLineClick(target.id);
      else props.onBackgroundClick();
    },
    onHover: (at) => {
      const target = at && targetAt(at, 14);
      setHover((h) => {
        if (!target || !at) return null;
        return h && sameTarget(h.target, target) && target.kind === "station" ? h : { target, ...at };
      });
    },
  });

  // --- Camera ------------------------------------------------------------------

  const insets = (): Insets => {
    const p = props.getPadding();
    const free = { top: p.top ?? 0, right: p.right ?? 0, bottom: p.bottom ?? 0, left: p.left ?? 0 };
    // Names sit on either side of the track here, so a phone splits its spare width evenly.
    return window.innerWidth >= 768 ? free : { ...free, left: 84, right: 112 };
  };
  /** For wide subjects: on a phone, the sides keep only what the badges at the lines' ends need. */
  const wideInsets = (side = 46): Insets =>
    window.innerWidth >= 768 ? insets() : { ...insets(), left: side, right: side };
  const showAll = (ms?: number) => frame(bounds, wideInsets(), 40, ms);
  const focusLine = focusLineId ? schematic.lines.find((l) => l.id === focusLineId) : undefined;
  const nearestId = located
    ? network.stations.find((s) => s.location.lat === located.nearest.lat && s.location.lng === located.nearest.lng)?.id
    : undefined;

  const show = (what: "open" | "trip" | "line", ms?: number) => {
    if (what !== "line" && legs) frame(areaOf(legs.flatMap((l) => l.points)), insets(), 34, ms);
    else if (focusLine) frame(areaOf(focusLine.points), wideInsets(72), 30, ms);
    else if (what !== "open") return;
    else if (window.innerWidth >= 768) showAll(ms);
    else frame(CENTRE, { ...insets(), left: 16, right: 16 }, 40, ms);
  };
  const reveal = (id: string) => {
    const at = schematic.stations.get(id)?.at[0];
    if (!at || !camera || !size) return;
    const free = insets();
    const [x, y] = [at[0] * camera.k + camera.x, at[1] * camera.k + camera.y];
    const margin = 24;
    const visible =
      x > free.left - margin &&
      x < size.width - margin &&
      y > free.top - margin &&
      y < size.height - free.bottom + margin;
    if (!visible) frame({ x1: at[0], x2: at[0], y1: at[1], y2: at[1] }, free, Math.max(camera.k, 24));
  };
  const cameraRef = useRef({ show, reveal });
  useEffect(() => {
    cameraRef.current = { show, reveal };
  });

  const sized = size !== null;
  const openedRef = useRef(false);
  useEffect(() => {
    if (!sized) return;
    cameraRef.current.show(openedRef.current ? "trip" : "open", openedRef.current ? undefined : 0);
    openedRef.current = true;
  }, [sized, legs]);
  useEffect(() => {
    if (openedRef.current && focusLineId) cameraRef.current.show("line");
  }, [focusLineId]);
  useEffect(() => {
    const id = selectedId ?? nearestId;
    if (id) cameraRef.current.reveal(id);
  }, [selectedId, nearestId]);

  // --- What is drawn -------------------------------------------------------------

  // Names and badges are placed for one zoom level and hold still while it changes.
  const [placedK, setPlacedK] = useState<number | null>(null);
  const k = camera?.k ?? null;
  useEffect(() => {
    if (k === null) return;
    const t = setTimeout(() => setPlacedK(k), placedK === null ? 0 : 140);
    return () => clearTimeout(t);
  }, [k, placedK]);

  const focusId = focusLine?.id ?? null;
  const strong = useMemo(() => {
    if (journey && legs) return new Set(journey.legs.flatMap((l) => [l.stationIds[0]!, l.stationIds.at(-1)!]));
    const on = focusId ? new Set(linesById.get(focusId)?.stationIds) : null;
    return new Set([...schematic.stations.values()].filter((s) => s.interchange && (!on || on.has(s.id))).map((s) => s.id));
  }, [schematic, journey, legs, focusId, linesById]);

  const badges = useMemo(() => {
    if (placedK === null) return [];
    const spots = badgeSpots(schematic, network.lines, placedK);
    if (journey && legs) return [];
    return focusId ? spots.filter((s) => s.lineId === focusId) : spots;
  }, [schematic, network, placedK, journey, legs, focusId]);

  const labels = useMemo(() => {
    if (placedK === null || !measure) return [];
    return nameStations({ schematic, network, journey, legs, focusId, toId, badges, k: placedK, measure });
  }, [schematic, network, journey, legs, focusId, toId, badges, placedK, measure]);

  const lit = hover?.target ?? highlight;
  const routeKey = journey?.legs.map((l) => `${l.lineId}:${l.stationIds[0]}:${l.stationIds.at(-1)}`).join("|");
  const px = camera ? 1 / camera.k : 0;
  const stroke = camera ? strokeAt(camera.k) * px : 0;
  // Mid-zoom the names would crowd, so they step back until they are placed again.
  const crowded = !camera || !placedK || Math.abs(Math.log(camera.k / placedK)) > 0.2;
  const spotOf = (id: string | null | undefined) => {
    const at = id ? schematic.stations.get(id)?.at[0] : undefined;
    return at && camera ? { x: at[0] * camera.k + camera.x, y: at[1] * camera.k + camera.y } : null;
  };
  const start = spotOf(fromId);
  const end = spotOf(toId);
  const ring = spotOf(selectedId);
  const litSpot = lit?.kind === "station" ? spotOf(lit.id) : null;
  const tip = litSpot ?? (hover?.target.kind === "line" ? hover : null);

  return (
    <div className="absolute inset-0 bg-diagram transition-opacity duration-150 ease-out starting:opacity-0">
      <div
        ref={boxRef}
        role="region"
        aria-label="Diagram of the Delhi Metro network. Arrow keys move it, plus and minus zoom."
        tabIndex={0}
        className={cx(
          "size-full touch-none overflow-hidden outline-offset-[-3px] select-none",
          hover ? "cursor-pointer" : "cursor-grab active:cursor-grabbing",
        )}
      >
        {camera && (
          <svg aria-hidden="true" className="size-full">
            <g transform={`translate(${camera.x} ${camera.y}) scale(${camera.k})`}>
              <Track
                schematic={schematic}
                quiet={legs !== null}
                focusId={focusId}
                litId={lit?.kind === "line" ? lit.id : null}
                stroke={stroke}
              />
              {legs && <TripLegs key={routeKey} legs={legs} stroke={stroke * 1.15} />}
              <SchematicStops schematic={schematic} strong={strong} stroke={stroke} ground={GROUND} />
            </g>

            {(litSpot ?? ring) && (
              <circle
                cx={(litSpot ?? ring)!.x}
                cy={(litSpot ?? ring)!.y}
                r={strokeAt(camera.k) * 1.1 + 4}
                className="fill-none stroke-accent"
                strokeWidth={2.5}
              />
            )}

            <g
              fontSize={TEXT_PX}
              strokeWidth={3.5}
              strokeLinejoin="round"
              paintOrder="stroke"
              className="stroke-diagram transition-opacity duration-150 ease-out"
              style={{ opacity: crowded ? 0 : 1 }}
            >
              <Names labels={labels} schematic={schematic} placedK={placedK ?? 1} x={camera.x} y={camera.y} k={camera.k} />
            </g>

            {start && (
              <circle cx={start.x} cy={start.y} r={7} className="fill-surface stroke-accent" strokeWidth={5} />
            )}
            {end && (
              <g transform={`translate(${end.x - 15} ${end.y - 37})`}>
                <path
                  d="M15 37s12-12.2 12-22A12 12 0 0 0 3 15c0 9.8 12 22 12 22Z"
                  className="fill-ink stroke-surface"
                  strokeWidth={2}
                />
                <circle cx={15} cy={15} r={4.5} className="fill-surface" />
              </g>
            )}
          </svg>
        )}

        {camera && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-150 ease-out"
            style={{ opacity: crowded ? 0 : 1 }}
          >
            {badges.map(({ key, lineId, at }) => (
              <span
                key={key}
                className="absolute top-0 left-0 flex rounded-md ring-2 ring-diagram"
                style={{
                  transform: `translate(${at[0] * camera.k + camera.x}px, ${at[1] * camera.k + camera.y}px) translate(-50%, -50%)`,
                }}
              >
                <LineBadge line={linesById.get(lineId)!} />
              </span>
            ))}
          </div>
        )}
      </div>

      {lit && tip && size && stationsById.size > 0 && (
        <div
          aria-hidden="true"
          className={cx(
            "pointer-events-none absolute z-10 -translate-x-1/2 rounded-xl bg-surface shadow-float",
            tip.y > 96 && "-translate-y-full",
          )}
          style={{ left: Math.min(size.width - 110, Math.max(110, tip.x)), top: tip.y + (tip.y > 96 ? -18 : 18) }}
        >
          <MapTooltip target={lit} network={network} />
        </div>
      )}

      <MapControls
        onZoom={(step) => zoomBy(step === 1 ? 1.5 : 1 / 1.5)}
        onShowAll={() => showAll()}
        onLocate={props.onLocate}
      />
    </div>
  );
}

interface TrackProps {
  schematic: Schematic;
  /** A trip is drawn on top, so every line steps back. */
  quiet: boolean;
  focusId: string | null;
  litId: string | null;
  stroke: number;
}

const Track = memo(function Track({ schematic, quiet, focusId, litId, stroke }: TrackProps) {
  const paths = useMemo(() => schematic.lines.map((l) => ({ ...l, d: pathOf(l.points) })), [schematic]);
  // The focused line goes on top of the ones it crosses.
  const ordered = focusId ? [...paths].sort((a, b) => Number(a.id === focusId) - Number(b.id === focusId)) : paths;
  return (
    <g fill="none" strokeLinejoin="round" strokeLinecap="round" strokeWidth={stroke}>
      {ordered.map((line) => (
        <path
          key={line.id}
          d={line.d}
          strokeWidth={line.id === litId && !quiet ? stroke * 1.4 : undefined}
          style={{ stroke: quiet || (focusId && line.id !== focusId) ? faded(line.color, GROUND) : line.color }}
        />
      ))}
    </g>
  );
});

interface NamesProps {
  labels: Label[];
  schematic: Schematic;
  placedK: number;
  x: number;
  y: number;
  k: number;
}

/** Station names, each held at the same pixel distance from its station while the diagram zooms. */
function Names({ labels, schematic, placedK, x, y, k }: NamesProps) {
  return labels.map((label) => {
    const [sx, sy] = schematic.stations.get(label.id)!.at[0]!;
    const left = sx * k + x + (label.x - sx) * placedK;
    const top = sy * k + y + (label.y - sy) * placedK;
    return (
      <text
        key={label.id}
        textAnchor={label.anchor}
        className={label.rank <= 1 ? "fill-ink font-semibold" : label.rank === 2 ? "fill-ink" : "fill-ink-2"}
      >
        {label.lines.map((line, i) => (
          <tspan key={i} x={left} y={top + i * TEXT_PX * 1.14}>
            {line}
          </tspan>
        ))}
      </text>
    );
  });
}

interface NameStations {
  schematic: Schematic;
  network: NetworkResponse;
  journey: Journey | null;
  legs: ReturnType<typeof schematicLegs> | null;
  focusId: string | null;
  toId: string | null;
  badges: ReturnType<typeof badgeSpots>;
  k: number;
  measure: TextMeasurer;
}

function nameStations({ schematic, network, journey, legs, focusId, toId, badges, k, measure }: NameStations): Label[] {
  const trip = journey && legs ? new Set(journey.legs.flatMap((l) => l.stationIds)) : null;
  const changes = new Set(journey?.legs.slice(1).map((l) => l.stationIds[0]!));
  const onLine = focusId ? new Set(network.lines.find((l) => l.id === focusId)?.stationIds) : null;

  const requests = network.stations.flatMap((s): LabelRequest[] => {
    const { interchange, terminus } = schematic.stations.get(s.id)!;
    const rank = (): number | null => {
      if (trip && journey) {
        if (s.id === journey.fromStationId || s.id === journey.toStationId) return 0;
        if (changes.has(s.id)) return 1;
        if (trip.has(s.id)) return 2;
      } else if (onLine) {
        // The line's ends and changes first, then as many stops as fit.
        return onLine.has(s.id) ? (interchange || terminus ? 2 : 3) : null;
      }
      return interchange ? 3 : terminus ? 4 : k >= NAME_ALL_K ? 5 : null;
    };
    const r = rank();
    return r === null ? [] : [{ id: s.id, name: s.name, rank: r, insist: r === 2 || (interchange && !trip && k >= 10) }];
  });

  const all = areaOf(schematic.lines.flatMap((l) => l.points));
  const view = { x: all.x1 - 15, y: all.y1 - 15, w: all.x2 - all.x1 + 30, h: all.y2 - all.y1 + 30 };
  const pin = toId ? schematic.stations.get(toId)?.at[0] : undefined;
  const blocked = badges.map((b) => badgeBox(b, k));
  if (pin) blocked.push({ x1: pin[0] - 14 / k, x2: pin[0] + 14 / k, y1: pin[1] - 38 / k, y2: pin[1] });
  return placeLabels(schematic, legs ?? [], requests, view, TEXT_PX / k, strokeAt(k) / k + 5 / k, measure, blocked);
}
