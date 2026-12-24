"use client";

import type { PaddingOptions } from "maplibre-gl";
import { memo, useEffect, useMemo, useRef, useState } from "react";

import {
  areaOf, badgeSpots, freeInsets, isSmall, namesStops, nameStations, nearestLine, nearestStation, strongStations, strokeAt, TEXT_PX,
} from "@/app/[city]/map/_lib/diagram";
import type { Guide } from "@/app/[city]/map/_lib/nav/guide";
import { usePanZoom } from "@/app/[city]/map/_lib/use-pan-zoom";
import { LineBadge } from "@/components/LineBadge";
import { faded, SchematicStops, TripLegs, WalkLinks } from "@/components/SchematicTrack";
import { cx } from "@/lib/cx";
import { routeKey } from "@/lib/metro/journey-parts";
import { buildSchematic, pathOf, pathUpTo, schematicLegs, type Pt, type Schematic } from "@/lib/metro/schematic";
import type { Label } from "@/lib/metro/schematic-labels";
import type { Journey, NetworkResponse } from "@/lib/metro/types";
import { useTextMeasurer } from "@/lib/text-measurer";

import { MapControls } from "./MapControls";
import { EndMarker, StartMarker } from "./MapMarkers";
import { MapTooltip, type MapTarget } from "./MapTooltip";
import type { Located } from "./MetroMap";
import { RiderMarker } from "./RiderMarker";

export interface DiagramMapProps {
  network: NetworkResponse;
  journey: Journey | null;
  fromId: string | null;
  toId: string | null;
  selectedId: string | null;
  focusLineId: string | null;
  highlight: MapTarget | null;
  located: Located | null;
  guide: Guide | null;
  /** What the panels cover. The rider's own marker needs less room around it than a trip. */
  getPadding: (around?: "rider") => PaddingOptions;
  onStationClick: (stationId: string) => void;
  onLineClick: (lineId: string) => void;
  onBackgroundClick: () => void;
  onLocate: () => Promise<void>;
  /** Called once there is something to see. */
  onDrawn: () => void;
}

const GROUND = "var(--diagram)";
/** How close the camera follows a rider, and how far they may drift from the middle before it moves. */
const FOLLOW_K = 34;
const DRIFT_PX = 28;

export const sameTarget = (a: MapTarget | null, b: MapTarget | null) => a?.kind === b?.kind && a?.id === b?.id;

/** The network as a line diagram you can move around in: the street map's other view. */
export function DiagramMap(props: DiagramMapProps) {
  const { network, journey, fromId, toId, selectedId, focusLineId, highlight, located, guide } = props;
  const boxRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<{ target: MapTarget; x: number; y: number } | null>(null);
  const measure = useTextMeasurer(boxRef, boxRef);

  const schematic = useMemo(() => buildSchematic(network), [network]);
  const bounds = useMemo(() => areaOf(schematic.lines.flatMap((l) => l.points)), [schematic]);
  const stationsById = useMemo(() => new Map(network.stations.map((s) => [s.id, s])), [network]);
  const linesById = useMemo(() => new Map(network.lines.map((l) => [l.id, l])), [network]);
  const legs = useMemo(
    () => (journey && journey.legs.length + journey.walks.length > 0 ? schematicLegs(schematic, journey) : null),
    [schematic, journey],
  );

  const targetAt = (at: { x: number; y: number }, reach: number): MapTarget | null => {
    if (!camera) return null;
    const p: Pt = [(at.x - camera.x) / camera.k, (at.y - camera.y) / camera.k];
    // Zoomed out, the stops almost touch: leave room between them to pick the line itself.
    const plain = namesStops(network, camera.k) ? reach / camera.k : Math.min(reach / camera.k, 0.3);
    const stationId = nearestStation(schematic, p, reach / camera.k, plain);
    if (stationId) return { kind: "station", id: stationId };
    // A planned route owns the map: the faded lines behind it stay quiet.
    const lineId = journey ? null : nearestLine(schematic, p, (reach * 0.7) / camera.k);
    return lineId ? { kind: "line", id: lineId } : null;
  };

  const { camera, size, frame, zoomBy, isMoving } = usePanZoom(boxRef, {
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
    onGrab: () => guide?.onFollow(false),
  });

  // --- Camera ------------------------------------------------------------------

  // Names sit on either side of the track here, so a phone splits its spare width evenly.
  const insets = () => freeInsets(props.getPadding());
  /** For wide subjects: on a phone, the sides keep only what the badges at the lines' ends need. */
  const wideInsets = (side = 46) => freeInsets(props.getPadding(), { left: side, right: side });
  // A small network has every station named, also beside the lines' ends.
  const showAll = (ms?: number) => frame(bounds, wideInsets(isSmall(network) ? 96 : 46), 40, ms);
  const focusLine = focusLineId ? schematic.lines.find((l) => l.id === focusLineId) : undefined;
  const nearestId = located
    ? network.stations.find((s) => s.location.lat === located.nearest.lat && s.location.lng === located.nearest.lng)?.id
    : undefined;

  const show = (what: "open" | "trip" | "line", ms?: number) => {
    if (what !== "line" && legs) frame(areaOf(legs.flatMap((l) => l.points)), insets(), 34, ms);
    else if (focusLine) {
      // The lowest station's name goes under the line.
      const free = wideInsets(72);
      frame(areaOf(focusLine.points), { ...free, bottom: free.bottom + 28 }, 44, ms);
    } else if (what !== "open") return;
    else if (window.innerWidth >= 768 || !network.diagram.opensOn) showAll(ms);
    else frame(network.diagram.opensOn, wideInsets(16), 40, ms);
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
  // The track behind the rider ends where they are.
  const ridden = useMemo(() => {
    if (!guide || !legs) return null;
    const { part, stop, t } = guide.spot;
    const leg = legs[part]!;
    const [from, to] = [leg.stopAt[stop]!, leg.stopAt[stop + 1]!];
    return [...legs.slice(0, part).map((l) => l.points), pathUpTo(leg.points, from + (to - from) * t)];
  }, [guide, legs]);
  const riderAt = ridden?.at(-1)?.at(-1);
  /** Keeps the rider in the middle of what the panels leave free. `arriving` when it starts to. */
  const follow = (arriving: boolean, ms?: number) => {
    if (!riderAt || !camera || !size) return;
    const free = freeInsets(props.getPadding("rider"), { left: 24, right: 24 });
    const [x, y] = riderAt;
    const [cx, cy] = [(free.left + size.width - free.right) / 2, (free.top + size.height - free.bottom) / 2];
    if (!arriving && (isMoving() || Math.hypot(x * camera.k + camera.x - cx, y * camera.k + camera.y - cy) < DRIFT_PX)) return;
    frame({ x1: x, x2: x, y1: y, y2: y }, free, arriving ? FOLLOW_K : camera.k, ms ?? (arriving ? 900 : 700));
  };
  const cameraRef = useRef({ show, reveal, follow });
  useEffect(() => {
    cameraRef.current = { show, reveal, follow };
  });

  const sized = size !== null;
  const openedRef = useRef(false);
  useEffect(() => {
    if (!sized) return;
    cameraRef.current.show(openedRef.current ? "trip" : "open", openedRef.current ? undefined : 0);
    openedRef.current = true;
  }, [sized, legs]);
  const following = guide?.following ?? false;
  const placed = camera !== null;
  const openedUnderWay = useRef(following);
  useEffect(() => {
    if (!following || !placed) return;
    // Opened in the middle of a trip, it is already with the rider.
    cameraRef.current.follow(true, openedUnderWay.current ? 0 : undefined);
    openedUnderWay.current = false;
  }, [following, placed]);
  useEffect(() => {
    if (following) cameraRef.current.follow(false);
  }, [guide, following]);
  // Back to planning, the whole trip comes back into view.
  const underWay = guide !== null;
  const wasUnderWay = useRef(underWay);
  useEffect(() => {
    if (wasUnderWay.current && !underWay) cameraRef.current.show("trip");
    wasUnderWay.current = underWay;
  }, [underWay]);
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

  const drawn = placedK !== null;
  const { onDrawn } = props;
  useEffect(() => {
    if (drawn) onDrawn();
  }, [drawn, onDrawn]);

  const focusId = focusLine?.id ?? null;
  const strong = useMemo(
    () => strongStations(schematic, legs && journey, focusId ? linesById.get(focusId) : undefined),
    [schematic, journey, legs, focusId, linesById],
  );

  const badges = useMemo(() => {
    if (placedK === null) return [];
    const spots = badgeSpots(schematic, network.lines, placedK);
    if (journey && legs) return [];
    return focusId ? spots.filter((s) => s.lineId === focusId) : spots;
  }, [schematic, network, placedK, journey, legs, focusId]);

  const labels = useMemo(() => {
    if (placedK === null || !measure) return [];
    const all = areaOf(schematic.lines.flatMap((l) => l.points));
    return nameStations({
      schematic, network, journey, legs, focusId, toId, badges, measure,
      view: { x: all.x1 - 15, y: all.y1 - 15, w: all.x2 - all.x1 + 30, h: all.y2 - all.y1 + 30 },
      px: 1 / placedK,
      k: placedK,
    });
  }, [schematic, network, journey, legs, focusId, toId, badges, placedK, measure]);

  const lit = hover?.target ?? highlight;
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
    <div className="absolute inset-0 bg-diagram">
      <div
        ref={boxRef}
        role="region"
        aria-label={`Diagram of the ${network.city.metro} network. Arrow keys move it, plus and minus zoom.`}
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
              <WalkLinks schematic={schematic} stroke={stroke} ground={GROUND} />
              {legs && <TripLegs key={routeKey(journey!)} legs={legs} stroke={stroke * 1.15} />}
              {ridden && (
                <path
                  d={ridden.map(pathOf).join("")}
                  fill="none"
                  strokeLinejoin="round"
                  strokeWidth={stroke * 1.25}
                  className="stroke-diagram"
                  strokeOpacity={0.68}
                />
              )}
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

            {start && <StartMarker transform={`translate(${start.x} ${start.y})`} />}
            {end && <EndMarker transform={`translate(${end.x} ${end.y})`} />}
          </svg>
        )}

        {camera && guide && !guide.offTrip && riderAt && (
          <div
            className="pointer-events-none absolute top-0 left-0 z-1"
            style={{ transform: `translate(${riderAt[0] * camera.k + camera.x}px, ${riderAt[1] * camera.k + camera.y}px)` }}
          >
            <RiderMarker onFoot={guide.onFoot} sure={guide.sure} />
          </div>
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
        onShowAll={() => (guide ? show("trip") : showAll())}
        onLocate={props.onLocate}
        guide={guide}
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
