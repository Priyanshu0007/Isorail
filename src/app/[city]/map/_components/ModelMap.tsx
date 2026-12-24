"use client";

import { Root, useConfigureContext, useFrame } from "@typegpu/react";
import { Landmark, RotateCw, TrainFront } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { TgpuRoot } from "typegpu";

import {
  areaOf, badgeBox, badgeSpots, freeInsets, namesStops, nameStations, nearestLine, nearestStation, strongStations, TEXT_PX,
} from "@/app/[city]/map/_lib/diagram";
import {
  linear, NetworkModel, projectModel, type Projected, type Trip,
} from "@/app/[city]/map/_lib/model/network-model";
import { calm, clamp, OrbitCamera, type Pose, type Px, type Vec3 } from "@/app/[city]/map/_lib/model/orbit-camera";
import { labelAreas, namePlaces, placeSpots, type PlaceName, type PlaceSpot, type Standing } from "@/app/[city]/map/_lib/model/place-spots";
import { useGpuRoot } from "@/app/[city]/map/_lib/model/gpu-root";
import { TRACK_WIDTH } from "@/app/[city]/map/_lib/model/mesh";
import { landmarkHeight } from "@/app/[city]/map/_lib/model/landmarks";
import { createRenderer, type ModelTheme, type Renderer } from "@/app/[city]/map/_lib/model/renderer";
import { ZoomSpot } from "@/app/[city]/map/_lib/model/zoom-spot";
import { useOrbitControls } from "@/app/[city]/map/_lib/model/use-orbit-controls";
import { reportNoWebGpu } from "@/app/[city]/map/_lib/use-webgpu";
import { LineBadge } from "@/components/LineBadge";
import { api } from "@/lib/api";
import { cx } from "@/lib/cx";
import { buildSchematic, pointAlong, schematicLegs, type Pt } from "@/lib/metro/schematic";
import type { Label } from "@/lib/metro/schematic-labels";
import { useTextMeasurer } from "@/lib/text-measurer";

import { sameTarget, type DiagramMapProps } from "./DiagramMap";
import { ControlButton, MapControls } from "./MapControls";
import { EndMarker, StartMarker } from "./MapMarkers";
import { MapTooltip, type MapTarget } from "./MapTooltip";
import { RiderMarker } from "./RiderMarker";

/** How the camera looks at the model once it is open, and as it opens. */
const LEANING = { yaw: -18, pitch: 50 };
const FLAT = { yaw: 0, pitch: 89 };
/** Following a rider, it looks along the track ahead of them from behind the train. */
const FOLLOW = { pitch: 42, k: 40, aheadUnits: 4, driftUnits: 0.5, turnDeg: 12 };
/** Phones have pixels to spare; past this, more of them only cost battery. */
const MAX_DPR = 2;
const SETTLED_MS = 110;

function standingPlaces(model: NetworkModel, camera: OrbitCamera): Standing[] {
  return model.places.flatMap(({ spot, size, grow }) => {
    if (grow.target === 0) return [];
    const [x, z] = spot.at;
    const [base, front, top] = [[x, 0, z], [x, 0, z + size * 0.45], [x, size * landmarkHeight(spot.place.kind), z]].map((p) => camera.project(p as Vec3));
    if (!base || !front || !top || base.x < 0 || base.y < 0 || base.x > camera.width || base.y > camera.height) return [];
    const half = size * 0.5 * camera.pose.k;
    return [{ spot, base: [base.x, base.y], box: { x1: base.x - half, x2: base.x + half, y1: top.y, y2: Math.max(base.y + 4, front.y) } }];
  });
}

/** What is under the pointer; a building stands for its station. */
interface Hit {
  target: MapTarget;
  place?: PlaceSpot;
}

/** A look at the model that the names were placed for. */
interface Seen {
  projected: Projected;
  places: Standing[];
  k: number;
  /** The track's width in pixels. */
  stroke: number;
  /** Where the panel ends and the controls begin; names under them would be cut off. */
  left: number;
  right: number;
  height: number;
}

const PLACES_KEY = "isorail:places";
/** Whether the rider wants public places on the model; on unless they said otherwise. */
function wantsPlaces() {
  try {
    return localStorage.getItem(PLACES_KEY) !== "off";
  } catch {
    return true;
  }
}

/** Riders who have turned the model once don't need telling how. */
let knowsTurning = false;

function readTheme(): ModelTheme {
  const style = getComputedStyle(document.documentElement);
  const token = (name: string) => linear(style.getPropertyValue(name));
  return {
    night: window.matchMedia("(prefers-color-scheme: dark)").matches,
    ground: token("--bg"),
    ink: token("--ink"),
    surface: token("--surface"),
    river: token("--river"),
  };
}

/** The diagram as a scale model, drawn with WebGPU. */
export function ModelMap(props: DiagramMapProps) {
  const root = useGpuRoot();
  return (
    root && (
      <Root root={root}>
        <Model root={root} {...props} />
      </Root>
    )
  );
}

function Model({ root, ...props }: DiagramMapProps & { root: TgpuRoot }) {
  const { network, journey, fromId, toId, selectedId, focusLineId, highlight, located, guide } = props;
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const namesRef = useRef<SVGGElement>(null);
  const badgesRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const riverRef = useRef<SVGTextElement>(null);
  const startRef = useRef<SVGGElement>(null);
  const endRef = useRef<SVGGElement>(null);
  const ringRef = useRef<SVGGElement>(null);
  const placesRef = useRef<SVGGElement>(null);
  const riderRef = useRef<HTMLDivElement>(null);
  const measure = useTextMeasurer(boxRef, boxRef);

  const schematic = useMemo(() => buildSchematic(network), [network]);
  const [model] = useState(() => new NetworkModel(schematic));
  const [camera] = useState(() => new OrbitCamera(areaOf(schematic.lines.flatMap((l) => l.points))));
  const [zoomSpot] = useState(() => new ZoomSpot());
  const linesById = useMemo(() => new Map(network.lines.map((l) => [l.id, l])), [network]);
  const focusLine = focusLineId ? linesById.get(focusLineId) : undefined;
  const trip = useMemo((): Trip | null => {
    const legs = journey ? schematicLegs(schematic, journey) : [];
    return legs.length > 0 ? { legs } : null;
  }, [schematic, journey]);
  const strong = useMemo(() => strongStations(schematic, trip && journey, focusLine), [schematic, trip, journey, focusLine]);

  // --- Drawing ---------------------------------------------------------------------

  const rendererRef = useRef<Renderer | null>(null);
  const themeRef = useRef<ModelTheme | null>(null);
  const [ready, setReady] = useState(false);
  const [sized, setSized] = useState(false);
  const { ref: contextRef, ctxRef } = useConfigureContext({ autoResize: false, alphaMode: "opaque" });
  const setCanvas = useCallback(
    (el: HTMLCanvasElement | null) => {
      canvasRef.current = el;
      contextRef(el);
    },
    [contextRef],
  );
  /** Set when something changed that neither the camera nor the model reports. */
  const redrawRef = useRef(true);

  useEffect(() => {
    let live = true;
    let made: Renderer | null = null;
    createRenderer(root, model).then(
      (renderer) => {
        if (!live) return renderer.destroy();
        made = rendererRef.current = renderer;
        redrawRef.current = true;
        setReady(true);
      },
      (error) => {
        if (!live) return;
        console.error("The 3D view could not start.", error);
        reportNoWebGpu();
      },
    );
    return () => {
      live = false;
      rendererRef.current = null;
      made?.destroy();
    };
  }, [root, model]);

  useEffect(() => {
    const night = window.matchMedia("(prefers-color-scheme: dark)");
    const read = () => {
      themeRef.current = readTheme();
      redrawRef.current = true;
    };
    read();
    night.addEventListener("change", read);
    return () => night.removeEventListener("change", read);
  }, []);

  useLayoutEffect(() => {
    const [box, canvas] = [boxRef.current, canvasRef.current];
    if (!box || !canvas) return;
    const fit = () => {
      const [width, height] = [box.clientWidth, box.clientHeight];
      if (width === 0 || height === 0) return;
      const dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      camera.resize(width, height);
      redrawRef.current = true;
      setSized(true);
    };
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    fit();
    return () => observer.disconnect();
  }, [camera]);

  // The places are only fetched once the rider zooms in towards them. They are an extra: without
  // them the model still works.
  const [nearPlaces, setNearPlaces] = useState(false);
  const [placesOn, setPlacesOn] = useState(wantsPlaces);
  useEffect(() => {
    model.allowPlaces(placesOn);
    redrawRef.current = true;
  }, [model, placesOn]);
  const loadPlaces = nearPlaces && placesOn;
  useEffect(() => {
    if (!loadPlaces) return;
    const ac = new AbortController();
    api
      .places(network.city.id, ac.signal)
      .then((places) => {
        model.setPlaces(placeSpots(schematic, network.stations, places, schematic.water?.path ?? []));
        redrawRef.current = true;
      })
      .catch(() => {});
    return () => ac.abort();
  }, [loadPlaces, model, schematic, network]);

  // --- Names and marks on top ----------------------------------------------------------

  const [seen, setSeen] = useState<Seen | null>(null);
  const placedFor = useRef<Pose | null>(null);
  const changedAt = useRef(0);
  const stale = useRef(true);
  /** The model in pixels as it is right now, worked out only when a pointer needs it. */
  const nowRef = useRef<Projected | null>(null);

  const moveOverlay = () => {
    const move = (el: SVGElement | HTMLElement | null, p: Px | null) => {
      if (!el) return;
      el.style.transform = p ? `translate(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px)` : "translate(-999px, -999px)";
    };
    const station = (id: string | null | undefined) =>
      id && model.schematic.stations.has(id) ? camera.project(model.stationTop(id)) : null;
    for (const el of namesRef.current?.children ?? []) move(el as SVGElement, station((el as SVGElement).dataset.station));
    for (const el of badgesRef.current?.children ?? []) {
      const at = (el as HTMLElement).dataset.at!.split(",").map(Number) as Vec3;
      move(el as HTMLElement, camera.project(at));
    }
    for (const el of placesRef.current?.children ?? []) {
      const [x, z] = (el as SVGElement).dataset.at!.split(",").map(Number) as Pt;
      move(el as SVGElement, camera.project([x, 0, z]));
    }
    const { water } = model.schematic;
    if (water) move(riverRef.current, camera.project([water.nameAt[0], 0, water.nameAt[1]]));
    move(startRef.current, station(fromId));
    move(endRef.current, station(toId));
    move(ringRef.current, station(ringRef.current?.dataset.station));
    const own = model.ownSpot;
    move(riderRef.current, own && camera.project(own));
    const tip = tipRef.current;
    if (tip?.dataset.station) {
      const over = tip.dataset.over?.split(",").map(Number) as Vec3 | undefined;
      const p = over ? camera.project(over) : station(tip.dataset.station);
      if (p) placeTip(tip, p, camera.width);
    }
  };

  const showNames = (on: boolean) => {
    for (const el of [namesRef.current, badgesRef.current, placesRef.current]) if (el) el.style.opacity = on ? "1" : "0";
  };

  const openedRef = useRef(false);
  const drawnRef = useRef(false);
  useFrame(({ deltaSeconds }) => {
    const [renderer, context, theme] = [rendererRef.current, ctxRef.current, themeRef.current];
    if (!renderer || !context || !theme || !openedRef.current) return;
    const seconds = Math.min(deltaSeconds, 0.05);
    const looked = camera.step(seconds);
    const { shape, train } = model.step(seconds);
    const now = performance.now();
    if (looked || shape) {
      nowRef.current = null;
      stale.current = true;
      changedAt.current = now;
    }
    const redraw = redrawRef.current;
    redrawRef.current = false;
    if (looked || shape || train || redraw) {
      const { k, yaw, pitch } = camera.pose;
      model.fitTo(k, zoomSpot.follow(camera.pose));
      if (k > model.placesFrom.major * 0.85) setNearPlaces(true);
      renderer.draw(context as GPUCanvasContext, camera, theme);
      moveOverlay();
      if (!drawnRef.current) {
        drawnRef.current = true;
        props.onDrawn();
      }
      // Turned or zoomed far enough, the names no longer suit their places: they step back until
      // the model rests and they are placed again.
      const p = placedFor.current;
      const far = !p || Math.abs(Math.log(k / p.k)) > 0.2 || Math.abs(yaw - p.yaw) > 12 || Math.abs(pitch - p.pitch) > 7;
      if (far || shape) showNames(false);
    }
    if (stale.current && now - changedAt.current > SETTLED_MS) {
      stale.current = false;
      placedFor.current = camera.pose;
      setSeen({
        projected: projectModel(model, camera), places: standingPlaces(model, camera),
        k: camera.pose.k, stroke: model.girth * TRACK_WIDTH * camera.pose.k,
        left: window.innerWidth >= 768 ? (props.getPadding().left ?? 0) - 104 : 0,
        right: camera.width - (window.innerWidth >= 768 ? 64 : 0),
        height: camera.height,
      });
    }
  });
  useLayoutEffect(() => {
    moveOverlay();
  });
  useLayoutEffect(() => {
    if (seen) showNames(true);
  }, [seen]);

  const focusId = focusLine?.id ?? null;
  const badges = useMemo(() => {
    if (!seen || trip) return [];
    const spots = badgeSpots(seen.projected.schematic, network.lines, 1);
    return spots
      .filter((s) => !focusId || s.lineId === focusId)
      .map((s, i) => ({ ...s, key: `${s.key}:${i}`, world: onLevel(camera, model, s.lineId, s.at) }));
  }, [seen, network, trip, focusId, camera, model]);

  const { labels, placeNames } = useMemo((): { labels: Label[]; placeNames: PlaceName[] } => {
    if (!seen || !measure) return { labels: [], placeNames: [] };
    const { schematic: view, legs } = seen.projected;
    const around = { standing: seen.places, schematic: view, stroke: seen.stroke };
    const marks = badges.map((b) => badgeBox(b, 1));
    // The best known places are landmarks to find your way by, so they are named before the
    // stations; on a trip, its stations come first.
    const first = trip ? [] : namePlaces(seen.places.filter((p) => p.spot.place.major), { ...around, taken: marks }, measure);
    const stationNames = nameStations({
      schematic: view, legs: trip && legs, journey: trip && journey, network, focusId, toId, badges,
      blocked: [...seen.places.map((p) => p.box), ...first.map((n) => n.area)],
      measure, k: seen.k, px: 1, quiet: true, view: { x: seen.left, y: 0, w: seen.right - seen.left, h: seen.height },
    });
    const taken = [...marks, ...first.map((n) => n.area), ...labelAreas(stationNames, measure)];
    const rest = seen.places
      .filter((p) => trip || !p.spot.place.major)
      .sort((p, q) => Number(q.spot.place.major) - Number(p.spot.place.major));
    return { labels: stationNames, placeNames: [...first, ...namePlaces(rest, { ...around, taken }, measure)] };
  }, [seen, measure, trip, journey, network, focusId, toId, badges]);

  // --- Pointer --------------------------------------------------------------------------

  const [hover, setHover] = useState<(Hit & Px) | null>(null);
  const [hinting, setHinting] = useState(!knowsTurning);
  const targetAt = (at: Px, reach: number): Hit | null => {
    const { schematic: view } = (nowRef.current ??= projectModel(model, camera));
    const p: Pt = [at.x, at.y];
    const { k } = camera.pose;
    // Zoomed out, the stops almost touch: leave room between them to pick the line itself.
    const stationId = nearestStation(view, p, reach, namesStops(network, k) ? reach : Math.min(reach, 0.3 * k));
    if (stationId) return { target: { kind: "station", id: stationId } };
    // A building stands for its station.
    const place = standingPlaces(model, camera).findLast(({ box }) => at.x > box.x1 && at.x < box.x2 && at.y > box.y1 && at.y < box.y2);
    if (place) return { target: { kind: "station", id: place.spot.place.stationId }, place: place.spot };
    const lineId = trip ? null : nearestLine(view, p, reach * 0.7);
    return lineId ? { target: { kind: "line", id: lineId } } : null;
  };
  const learned = () => {
    knowsTurning = true;
    setHinting(false);
  };
  useOrbitControls(boxRef, camera, {
    onTap: (at, pointerType) => {
      const target = targetAt(at, pointerType === "mouse" ? 14 : 24)?.target;
      if (target?.kind === "station") props.onStationClick(target.id);
      else if (target?.kind === "line") props.onLineClick(target.id);
      else props.onBackgroundClick();
    },
    onHover: (at) => {
      const hit = at && targetAt(at, 14);
      setHover((h) => {
        if (!hit) return null;
        const same = h && sameTarget(h.target, hit.target) && h.place === hit.place;
        return same && hit.target.kind === "station" ? h : { ...hit, ...at };
      });
    },
    onTurn: learned,
    onZoom: (at) => zoomSpot.zoomedAt(camera.floorAt(at)),
    onGrab: () => guide?.onFollow(false),
  });
  useEffect(() => {
    if (!hinting || !ready) return;
    const t = setTimeout(() => setHinting(false), 9000);
    return () => clearTimeout(t);
  }, [hinting, ready]);

  const lit = hover?.target ?? highlight;
  const litLine = lit?.kind === "line" ? lit.id : null;
  useEffect(() => model.light(litLine), [model, litLine]);

  // --- Camera ----------------------------------------------------------------------------

  const onFloor = (paths: { points: Pt[] }[]): Vec3[] => paths.flatMap(({ points }) => points.map(([x, z]): Vec3 => [x, 0, z]));
  /** What to look at now, and how to fit it in. */
  const subject = (turn: Pick<Pose, "yaw" | "pitch">, what: "chosen" | "start" | "all" = "chosen"): Pose => {
    const padding = props.getPadding();
    // The model has air around it as it is, so on desktop it may use more of the view. A trip keeps
    // the room its destination's name needs beside the controls.
    if (window.innerWidth >= 768) {
      padding.left = (padding.left ?? 0) - 36;
      if (!(what === "chosen" && trip)) padding.right = (padding.right ?? 0) - 72;
    }
    const sides = (px: number) => freeInsets(padding, { left: px, right: px });
    if (what === "chosen" && trip) return camera.framing(onFloor(trip.legs), freeInsets(padding), 48, turn);
    const line = what === "chosen" && focusId ? schematic.lines.find((l) => l.id === focusId) : undefined;
    if (line) return camera.framing(onFloor([line]), sides(72), 44, turn);
    const { opensOn } = network.diagram;
    if (what === "all" || window.innerWidth >= 768 || !opensOn) return camera.framing(onFloor(schematic.lines), sides(46), 40, turn);
    const { x1, x2, y1, y2 } = opensOn;
    return camera.framing([[x1, 0, y1], [x2, 0, y1], [x1, 0, y2], [x2, 0, y2]], sides(16), 40, turn);
  };
  const nearestId = located
    ? network.stations.find((s) => s.location.lat === located.nearest.lat && s.location.lng === located.nearest.lng)?.id
    : undefined;

  /** The rider's train on the trip's own track, and how the camera looks at it from behind. */
  const own = useMemo(() => {
    const leg = guide && trip?.legs[guide.spot.part];
    if (!leg) return null;
    const [from, to] = [leg.stopAt[guide.spot.stop]!, leg.stopAt[guide.spot.stop + 1]!];
    return { leg: guide.spot.part, distance: from + (to - from) * guide.spot.t };
  }, [guide, trip]);
  const behind = (k: number): Pose | null => {
    const leg = own && trip?.legs[own.leg];
    if (!leg) return null;
    const [x, z] = pointAlong(leg.points, own.distance);
    // At the end of the track there is nothing ahead, so it keeps looking the way it came.
    const start = Math.max(0, Math.min(own.distance, leg.length - FOLLOW.aheadUnits));
    const [[ax, az], [bx, bz]] = [pointAlong(leg.points, start), pointAlong(leg.points, start + FOLLOW.aheadUnits)];
    const free = freeInsets(props.getPadding("rider"), { left: 24, right: 24 });
    return {
      x, z, k,
      yaw: (Math.atan2(ax - bx, az - bz) * 180) / Math.PI,
      pitch: FOLLOW.pitch,
      cx: (free.left + camera.width - free.right) / 2,
      // Below the middle: what is ahead matters more than what is behind.
      cy: free.top + (camera.height - free.top - free.bottom) * 0.62,
    };
  };

  const actions = {
    open: () => {
      const instant = calm();
      model.opensAt(subject(LEANING).k);
      model.show({ trip, focusId, strong }, instant || guide !== null);
      // Opened in the middle of a trip, it is already with the rider.
      const rider = guide?.following ? behind(FOLLOW.k) : null;
      if (rider) {
        model.opensAt(rider.k);
        return camera.set(rider);
      }
      if (instant) return camera.set(subject(LEANING));
      // It opens as the flat diagram, then leans back.
      camera.set(subject(FLAT));
      camera.moveTo(subject(LEANING), 1700, "in-out");
    },
    overview: () => {
      zoomSpot.toMiddle();
      camera.moveTo(subject(LEANING), 900);
    },
    show: (follow: boolean) => {
      model.show({ trip, focusId, strong }, calm());
      redrawRef.current = true;
      if (follow) {
        // Its places wait until the rider zooms in from here.
        const to = subject(camera.pose);
        model.opensAt(to.k);
        zoomSpot.toMiddle();
        camera.moveTo(to, 800);
      } else if (!trip && !focusId) model.opensAt(subject(camera.pose, "start").k);
    },
    /** Keeps up with the rider. `arriving` when it starts to. */
    follow: (arriving: boolean) => {
      const to = behind(arriving ? FOLLOW.k : camera.pose.k);
      if (!to || (!arriving && camera.moving)) return;
      const { x, z, yaw, cx, cy } = camera.pose;
      const turn = Math.abs(((((to.yaw - yaw) % 360) + 540) % 360) - 180);
      const still = Math.hypot(to.x - x, to.z - z) < FOLLOW.driftUnits && Math.hypot(to.cx - cx, to.cy - cy) < 28;
      if (!arriving && still && turn < FOLLOW.turnDeg) return;
      if (arriving) model.opensAt(to.k);
      zoomSpot.toMiddle();
      camera.moveTo(to, arriving ? 1100 : 900, arriving ? "in-out" : "out");
    },
    reveal: (id: string) => {
      const p = camera.project(model.stationTop(id));
      const free = freeInsets(props.getPadding());
      const margin = 24;
      const visible =
        p && p.x > free.left - margin && p.x < camera.width - margin &&
        p.y > free.top - margin && p.y < camera.height - free.bottom + margin;
      if (visible) return;
      zoomSpot.toMiddle();
      camera.moveTo(camera.framing([model.stationTop(id)], free, Math.max(camera.pose.k, 24), camera.pose), 600);
    },
  };
  const actionsRef = useRef(actions);
  useLayoutEffect(() => {
    actionsRef.current = actions;
  });

  const shownRef = useRef({ trip, focusId });
  useEffect(() => {
    if (!ready || !sized) return;
    const before = shownRef.current;
    shownRef.current = { trip, focusId };
    if (!openedRef.current) {
      openedRef.current = true;
      return actionsRef.current.open();
    }
    // Follow a new trip or line; closing one leaves the camera where the rider put it.
    actionsRef.current.show((trip !== before.trip && trip !== null) || (focusId !== before.focusId && focusId !== null));
  }, [ready, sized, trip, focusId, strong]);
  useEffect(() => {
    const id = selectedId ?? nearestId;
    if (id && openedRef.current) actionsRef.current.reveal(id);
  }, [selectedId, nearestId]);

  // A trip under way: the model's train is the rider's, and the camera rides along.
  useEffect(() => {
    if (!ready || !sized) return;
    model.ride(own);
    redrawRef.current = true;
  }, [model, own, ready, sized]);
  const following = guide?.following ?? false;
  const wasFollowing = useRef(following);
  useEffect(() => {
    if (following && openedRef.current) actionsRef.current.follow(!wasFollowing.current);
    wasFollowing.current = following;
  }, [guide, following, ready, sized]);
  // Back to planning, the whole trip comes back into view.
  const underWay = guide !== null;
  const wasUnderWay = useRef(underWay);
  useEffect(() => {
    if (wasUnderWay.current && !underWay) actionsRef.current.overview();
    wasUnderWay.current = underWay;
  }, [underWay]);

  // --- Page ----------------------------------------------------------------------------------

  const ringed = lit?.kind === "station" ? lit.id : selectedId;
  return (
    <div className="absolute inset-0 bg-bg">
      <div
        ref={boxRef}
        role="region"
        aria-label={`3D model of the ${network.city.metro} network. Arrow keys move it, Shift with the arrow keys turns it, plus and minus zoom.`}
        tabIndex={0}
        className={cx(
          "size-full touch-none overflow-hidden outline-offset-[-3px] select-none",
          hover ? "cursor-pointer" : "cursor-grab active:cursor-grabbing",
        )}
      >
        <canvas
          ref={setCanvas}
          aria-hidden="true"
          className="block size-full"
        />
        <svg aria-hidden="true" className={cx("pointer-events-none absolute inset-0 size-full", !ready && "invisible")}>
          <text
            ref={riverRef}
            textAnchor="middle"
            fontSize={TEXT_PX}
            className="fill-ink-3 font-medium italic"
            style={{ letterSpacing: "0.02em" }}
          >
            {schematic.water?.name}
          </text>
          {ringed && (
            <g ref={ringRef} data-station={ringed} className="fill-none">
              <circle r={15} className="stroke-bg" strokeWidth={6} />
              <circle r={15} className="stroke-accent" strokeWidth={2.5} />
            </g>
          )}
          <g
            ref={namesRef}
            fontSize={TEXT_PX}
            strokeWidth={3.5}
            strokeLinejoin="round"
            paintOrder="stroke"
            className="stroke-bg transition-opacity duration-150 ease-out"
          >
            {seen && <Names labels={labels} seen={seen} />}
          </g>
          <g
            ref={placesRef}
            fontSize={TEXT_PX}
            strokeWidth={3.5}
            strokeLinejoin="round"
            paintOrder="stroke"
            className="fill-place stroke-bg font-medium transition-opacity duration-150 ease-out"
          >
            {placeNames.map(({ spot, lines, anchor, dx, dy }) => (
              <text key={spot.place.id} textAnchor={anchor} data-at={spot.at.join(",")}>
                {lines.map((line, i) => (
                  <tspan key={i} x={dx} y={dy + i * TEXT_PX * 1.14}>
                    {line}
                  </tspan>
                ))}
              </text>
            ))}
          </g>
          {fromId && <StartMarker ref={startRef} />}
          {toId && <EndMarker ref={endRef} />}
        </svg>
        <div
          ref={badgesRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-150 ease-out"
        >
          {badges.map(({ key, lineId, world }) => (
            <span key={key} data-at={world.join(",")} className="absolute top-0 left-0 size-0">
              <span className="absolute flex -translate-1/2 rounded-md ring-2 ring-bg">
                <LineBadge line={linesById.get(lineId)!} />
              </span>
            </span>
          ))}
        </div>
      </div>

      {guide && !guide.offTrip && (
        <div ref={riderRef} className="pointer-events-none absolute top-0 left-0">
          <RiderMarker onFoot={guide.onFoot} sure={guide.sure} raised />
        </div>
      )}

      {lit && (lit.kind === "station" || hover) && (
        <div
          ref={(el) => {
            tipRef.current = el;
            if (el && hover && lit.kind === "line") placeTip(el, hover, camera.width);
          }}
          data-station={lit.kind === "station" ? lit.id : undefined}
          data-over={hover?.place && [hover.place.at[0], landmarkHeight(hover.place.place.kind), hover.place.at[1]].join(",")}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 z-10 rounded-xl bg-surface shadow-float"
        >
          <MapTooltip target={lit} network={network} place={hover?.place?.place} />
        </div>
      )}

      <p
        className={cx(
          "pointer-events-none absolute bottom-[calc(var(--sheet-h,0px)+6.5rem)] left-3 rounded-full bg-ink px-3.5 py-1.5 text-[13px] text-surface shadow-float transition-opacity duration-200 ease-out md:top-[4.25rem] md:right-3 md:bottom-auto md:left-auto",
          // On a phone it would lie over the start of a trip.
          trip && "max-md:hidden",
          guide && "hidden",
          (!hinting || !ready) && "opacity-0",
        )}
        aria-hidden={!hinting}
      >
        <span className="pointer-coarse:hidden">{placesOn && "Zoom in for places nearby. "}Right-drag to turn.</span>
        <span className="hidden pointer-coarse:inline">{placesOn && "Pinch for places nearby. "}Twist to turn.</span>
      </p>

      <MapControls
        onZoom={(step) => {
          const { cx: x, cy: y } = camera.pose;
          zoomSpot.toMiddle();
          camera.moveTo(camera.zoomed(camera.pose, step === 1 ? 1.5 : 1 / 1.5, { x, y }), 220);
        }}
        onShowAll={() => {
          zoomSpot.toMiddle();
          if (guide) return actionsRef.current.overview();
          camera.moveTo(subject(camera.pose, "all"), 700);
        }}
        onLocate={props.onLocate}
        guide={guide}
      >
        <ControlButton
          label="Turn the model"
          onClick={() => {
            learned();
            guide?.onFollow(false);
            camera.moveTo({ ...camera.pose, yaw: camera.pose.yaw + 45 }, 600);
          }}
        >
          <RotateCw className="size-[1.125rem]" />
        </ControlButton>
        <ControlButton
          label="Places nearby"
          pressed={placesOn}
          onClick={() => {
            const on = !placesOn;
            setHinting(false);
            setPlacesOn(on);
            try {
              localStorage.setItem(PLACES_KEY, on ? "on" : "off");
            } catch {
              // Private windows may refuse; the choice then lasts for this visit.
            }
            if (!on) return;
            // Too far out to see any, it moves in until they come up.
            const { cx: x, cy: y, k } = camera.pose;
            const step = (model.placesFrom.all * 1.05) / k;
            if (step <= 1) return;
            zoomSpot.toMiddle();
            camera.moveTo(camera.zoomed(camera.pose, step, { x, y }), 600);
          }}
        >
          <Landmark className="size-[1.125rem]" />
        </ControlButton>
        {!guide && trip?.legs.some((l) => l.lineId !== null) && (
          <ControlButton label="Run the train again" onClick={() => model.runTrain()}>
            <TrainFront className="size-[1.125rem]" />
          </ControlButton>
        )}
      </MapControls>
    </div>
  );
}

/** Puts a tooltip above a point, or below it near the top, and keeps it inside the view. */
function placeTip(el: HTMLElement, at: Px, width: number) {
  const above = at.y > 96;
  const x = clamp(110, at.x, Math.max(110, width - 110));
  el.style.transform = `translate(${x}px, ${at.y + (above ? -20 : 20)}px) translate(-50%, ${above ? "-100%" : "0"})`;
}

/** Where a badge placed in the view stands in the model: at its line's height, under that pixel. */
function onLevel(camera: OrbitCamera, model: NetworkModel, lineId: string, [px, py]: Pt): Vec3 {
  const strip = model.lines.find((l) => l.lineId === lineId)!;
  const y = model.heightOf(strip);
  let [x, z] = [camera.pose.x, camera.pose.z];
  // Newton's steps on the camera's own projection: a few land well within a pixel.
  for (let i = 0; i < 8; i++) {
    const [p, right, down] = [[x, y, z], [x + 0.1, y, z], [x, y, z + 0.1]].map((at) => camera.project(at as Vec3));
    if (!p || !right || !down) break;
    const [ax, ay, bx, by] = [right.x - p.x, right.y - p.y, down.x - p.x, down.y - p.y];
    const area = ax * by - ay * bx;
    if (Math.abs(area) < 1e-9) break;
    const [ex, ey] = [px - p.x, py - p.y];
    x += (0.1 * (ex * by - ey * bx)) / area;
    z += (0.1 * (ey * ax - ex * ay)) / area;
  }
  return [x, y, z];
}

/** Station names, each drawn at the same distance from its station while the model moves. */
function Names({ labels, seen }: { labels: Label[]; seen: Seen }) {
  return labels.map((label) => {
    const [sx, sy] = seen.projected.schematic.stations.get(label.id)!.at[0]!;
    return (
      <text
        key={label.id}
        data-station={label.id}
        textAnchor={label.anchor}
        className={label.rank <= 1 ? "fill-ink font-semibold" : label.rank === 2 ? "fill-ink" : "fill-ink-2"}
      >
        {label.lines.map((line, i) => (
          <tspan key={i} x={label.x - sx} y={label.y - sy + i * TEXT_PX * 1.14}>
            {line}
          </tspan>
        ))}
      </text>
    );
  });
}
