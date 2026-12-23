"use client";

import "maplibre-gl/dist/maplibre-gl.css";

import type {
  GeoJSONSource,
  Map as MapLibreMap,
  Marker,
  PaddingOptions,
  Point,
  Popup,
} from "maplibre-gl";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { isSmall } from "@/app/[city]/map/_lib/diagram";
import { emptyFC, lngLatBounds, networkGeo, routeGeo, runsNorthSouth, toLngLat } from "@/app/[city]/map/_lib/map-geo";
import {
  addMetroLayers,
  blankStyle,
  emphasise,
  LINE_HIT,
  provideImages,
  ROUTE_STOP,
  STATION_HIT,
} from "@/app/[city]/map/_lib/map-layers";
import type { Bounds, City, Journey, LatLng, NetworkResponse } from "@/lib/metro/types";

import { MapControls } from "./MapControls";
import { MapTooltip, type MapTarget } from "./MapTooltip";

/** Where the rider is and the station closest to them. */
export interface Located {
  user: LatLng;
  nearest: LatLng;
}

interface MetroMapProps {
  city: City;
  network: NetworkResponse | null;
  journey: Journey | null;
  fromId: string | null;
  toId: string | null;
  selectedId: string | null;
  focusLineId: string | null;
  /** A line or station hovered in the panel, lit up on the map too. */
  highlight: MapTarget | null;
  located: Located | null;
  /** Space the floating panels cover, so the camera frames what is left. */
  getPadding: () => PaddingOptions;
  onStationClick: (stationId: string) => void;
  onLineClick: (lineId: string) => void;
  onBackgroundClick: () => void;
  onLocate: () => Promise<void>;
  /** Called once there is something to see. */
  onDrawn: () => void;
}

const STYLE_URL = {
  light: "https://tiles.openfreemap.org/styles/positron",
  dark: "https://tiles.openfreemap.org/styles/dark",
};
/** Degrees around the network: wide enough to frame it on a large monitor, tight enough not to get lost. */
const ROAM = { lng: 1.6, lat: 1.2 };
const roamingBounds = (b: Bounds): [[number, number], [number, number]] => [
  [b.minLng - ROAM.lng, b.minLat - ROAM.lat],
  [b.maxLng + ROAM.lng, b.maxLat + ROAM.lat],
];
const ROUTE_DRAW_MS = 900;

type Scheme = keyof typeof STYLE_URL;

function useColorScheme(): Scheme {
  const [scheme, setScheme] = useState<Scheme>("light");
  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => setScheme(query.matches ? "dark" : "light");
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return scheme;
}

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The station or line under a point: the closest station wins, then a line. */
function targetAt(map: MapLibreMap, point: Point): MapTarget | null {
  const layers = [STATION_HIT, ROUTE_STOP].filter((l) => map.getLayer(l));
  let best: { id: string; distance: number } | null = null;
  for (const feature of map.queryRenderedFeatures(point, { layers })) {
    if (feature.geometry.type !== "Point") continue;
    const at = map.project(feature.geometry.coordinates as [number, number]);
    const distance = Math.hypot(at.x - point.x, at.y - point.y);
    if (!best || distance < best.distance) best = { id: String(feature.properties.id), distance };
  }
  if (best) return { kind: "station", id: best.id };
  if (!map.getLayer(LINE_HIT)) return null;
  const line = map.queryRenderedFeatures(point, { layers: [LINE_HIT] })[0];
  return line ? { kind: "line", id: String(line.properties.id) } : null;
}

const sameTarget = (a: MapTarget | null, b: MapTarget | null) => a?.kind === b?.kind && a?.id === b?.id;

function markerElement(kind: "from" | "to" | "user"): HTMLElement {
  const el = document.createElement("div");
  el.setAttribute("aria-hidden", "true");
  el.style.pointerEvents = "none";
  if (kind === "from") {
    el.innerHTML = `<div style="width:18px;height:18px;border-radius:9999px;background:var(--surface);border:5px solid var(--accent);box-shadow:var(--shadow-float)"></div>`;
  } else if (kind === "to") {
    el.innerHTML = `<svg width="30" height="38" viewBox="0 0 30 38" style="filter:drop-shadow(0 2px 3px rgb(0 0 0 / .3))"><path d="M15 37s12-12.2 12-22A12 12 0 0 0 3 15c0 9.8 12 22 12 22Z" fill="var(--ink)" stroke="var(--surface)" stroke-width="2"/><circle cx="15" cy="15" r="4.5" fill="var(--surface)"/></svg>`;
  } else {
    el.innerHTML = `<div style="width:16px;height:16px;border-radius:9999px;background:var(--accent);border:3px solid var(--surface);box-shadow:var(--shadow-float)"></div>`;
  }
  return el;
}

export function MetroMap(props: MetroMapProps) {
  const { network, journey, fromId, toId, selectedId, focusLineId, highlight, located } = props;
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const libRef = useRef<typeof import("maplibre-gl") | null>(null);
  const markersRef = useRef<Partial<Record<"from" | "to" | "user", Marker>>>({});
  const popupRef = useRef<Popup | null>(null);
  const framedRef = useRef(false);
  const pointerRef = useRef(toLngLat(props.city.center));
  const propsRef = useRef(props);
  const [styleVersion, setStyleVersion] = useState(0);
  const [hover, setHover] = useState<MapTarget | null>(null);
  const [tooltipEl, setTooltipEl] = useState<HTMLElement | null>(null);
  const scheme = useColorScheme();
  const schemeRef = useRef(scheme);
  const ready = styleVersion > 0;

  const geo = useMemo(() => (network ? networkGeo(network) : null), [network]);
  const route = useMemo(
    () => (network && geo && journey && journey.legs.length + journey.walks.length > 0 ? routeGeo(network, geo.tracks, journey) : null),
    [network, geo, journey],
  );
  // The map wins over the panel when both report a hover.
  const lit = hover ?? highlight;

  useEffect(() => {
    propsRef.current = props;
  });

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    let map: MapLibreMap | undefined;

    (async () => {
      const lib = await import("maplibre-gl");
      if (cancelled || !containerRef.current) return;
      lib.setWorkerUrl("/vendor/maplibre-gl-worker.mjs");
      libRef.current = lib;

      const created = new lib.Map({
        container: containerRef.current,
        style: STYLE_URL[schemeRef.current],
        center: toLngLat(propsRef.current.city.center),
        zoom: 10,
        minZoom: 8,
        maxZoom: 17,
        attributionControl: { compact: true },
        dragRotate: false,
        pitchWithRotate: false,
      });
      map = created;
      mapRef.current = created;
      created.touchZoomRotate.disableRotation();
      created.keyboard.disableRotation();
      provideImages(created);

      created.once("load", () => propsRef.current.onDrawn());
      let styled = false;
      created.on("style.load", () => {
        styled = true;
        addMetroLayers(created);
        setStyleVersion((v) => v + 1);
      });
      // Without the street map's style, draw the metro on a plain background instead of nothing.
      created.on("error", (e) => {
        if (styled) return;
        styled = true;
        console.warn("Street map unavailable, drawing the metro alone.", e.error);
        created.setStyle(blankStyle(), { diff: false });
      });

      const tooltip = document.createElement("div");
      tooltip.setAttribute("aria-hidden", "true");
      popupRef.current = new lib.Popup({
        closeButton: false,
        closeOnClick: false,
        focusAfterOpen: false,
        className: "metro-tooltip",
        maxWidth: "none",
        offset: 14,
      }).setDOMContent(tooltip);
      setTooltipEl(tooltip);

      const usable = (target: MapTarget | null) =>
        // A planned route owns the map: the faded lines behind it stay quiet.
        target?.kind === "line" && propsRef.current.journey ? null : target;

      if (window.matchMedia("(hover: hover)").matches) {
        created.on("mousemove", (e) => {
          const target = usable(targetAt(created, e.point));
          pointerRef.current = [e.lngLat.lng, e.lngLat.lat];
          if (target?.kind === "line") popupRef.current?.setLngLat(e.lngLat);
          created.getCanvas().style.cursor = target ? "pointer" : "";
          setHover((h) => (sameTarget(h, target) ? h : target));
        });
        created.on("mouseout", () => setHover(null));
        // The map slides out from under a still pointer, so whatever it was over no longer is.
        created.on("movestart", () => setHover(null));
      }

      created.on("click", (e) => {
        const target = usable(targetAt(created, e.point));
        if (target?.kind === "station") propsRef.current.onStationClick(target.id);
        else if (target?.kind === "line") propsRef.current.onLineClick(target.id);
        else propsRef.current.onBackgroundClick();
      });
    })();

    return () => {
      cancelled = true;
      mapRef.current = null;
      markersRef.current = {};
      framedRef.current = false;
      map?.remove();
      // Next hides this page instead of discarding it, so the next map must start from scratch.
      setStyleVersion(0);
    };
  }, []);

  // Follow the system light/dark setting.
  useEffect(() => {
    if (schemeRef.current === scheme) return;
    schemeRef.current = scheme;
    mapRef.current?.setStyle(STYLE_URL[scheme], { diff: false });
  }, [scheme]);

  // Network data.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !geo || !ready) return;
    map.getSource<GeoJSONSource>("net-lines")?.setData(geo.lines);
    map.getSource<GeoJSONSource>("net-walks")?.setData(geo.walks);
    map.getSource<GeoJSONSource>("net-stations")?.setData(geo.stations);
    map.getSource<GeoJSONSource>("net-badges")?.setData(geo.badges);
  }, [geo, ready, styleVersion]);

  const focusPoints = useMemo(() => {
    const ids = new Set(network?.lines.find((l) => l.id === focusLineId)?.stationIds);
    return network?.stations.filter((s) => ids.has(s.id)).map((s) => s.location) ?? [];
  }, [network, focusLineId]);

  const hasRoute = route !== null;
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    emphasise(map, {
      route: hasRoute,
      lineId: focusLineId,
      northSouth: focusPoints.length > 0 && runsNorthSouth(focusPoints),
      nameAll: network !== null && isSmall(network),
    });
  }, [hasRoute, focusLineId, focusPoints, network, ready, styleVersion]);

  // The route draws itself from start to destination, once per trip.
  const drawnRef = useRef<typeof route>(null);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    map.getSource<GeoJSONSource>("route-walks")?.setData(route?.walks ?? emptyFC());
    const legs = map.getSource<GeoJSONSource>("route-legs");
    const stops = map.getSource<GeoJSONSource>("route-stops");
    if (!route) {
      drawnRef.current = null;
      legs?.setData(emptyFC());
      stops?.setData(emptyFC());
      return;
    }
    stops?.setData(route.stops);
    if (drawnRef.current === route || prefersReducedMotion()) {
      legs?.setData(route.legsAt(1));
      return;
    }
    const startedAt = performance.now();
    let frame = requestAnimationFrame(function draw(now) {
      const t = Math.min(1, Math.max(0, (now - startedAt) / ROUTE_DRAW_MS));
      legs?.setData(route.legsAt(1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(draw);
      else drawnRef.current = route;
    });
    return () => cancelAnimationFrame(frame);
  }, [route, ready, styleVersion]);

  // --- Camera ------------------------------------------------------------------

  const frame = (points: LatLng[], maxZoom: number, duration = 700) => {
    mapRef.current?.fitBounds(lngLatBounds(points), {
      padding: propsRef.current.getPadding(),
      absolutePadding: true,
      maxZoom,
      duration,
    });
  };
  const showAll = (duration?: number) => {
    if (network) frame(network.stations.map((s) => s.location), 13.5, duration);
  };
  const cameraRef = useRef({ frame, showAll });
  useEffect(() => {
    cameraRef.current = { frame, showAll };
  });

  // Open on the whole network. Where a phone is too narrow for that to be legible, it opens on the city's centre.
  useEffect(() => {
    if (!network || !ready || framedRef.current) return;
    framedRef.current = true;
    mapRef.current?.setMaxBounds(roamingBounds(network.bounds));
    const { phoneView } = network;
    if (window.innerWidth >= 768 || !phoneView) cameraRef.current.showAll(0);
    else {
      const { center, zoom } = phoneView;
      mapRef.current?.jumpTo({ center: toLngLat(center), zoom, padding: propsRef.current.getPadding() });
    }
  }, [network, ready]);

  useEffect(() => {
    // A walk alone is short: closer in, its two names have room.
    if (route && ready) cameraRef.current.frame(route.points, journey?.legs.length === 0 ? 16 : 14);
  }, [route, ready, journey]);

  useEffect(() => {
    if (ready && focusPoints.length > 0) cameraRef.current.frame(focusPoints, 13);
  }, [focusPoints, ready]);

  // Ring the selected station, and bring it out from under the panels if it is hidden.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    map.setFilter("selected-station", ["==", ["get", "id"], selectedId ?? ""]);
  }, [selectedId, ready, styleVersion]);
  useEffect(() => {
    const map = mapRef.current;
    const station = network?.stations.find((s) => s.id === selectedId);
    if (!map || !ready || !station) return;
    const padding = propsRef.current.getPadding();
    const { x, y } = map.project(toLngLat(station.location));
    const { clientWidth, clientHeight } = map.getContainer();
    const margin = 24;
    const visible =
      x > (padding.left ?? 0) - margin &&
      x < clientWidth - margin &&
      y > (padding.top ?? 0) - margin &&
      y < clientHeight - (padding.bottom ?? 0) + margin;
    if (!visible) map.easeTo({ center: toLngLat(station.location), padding, duration: 500 });
  }, [selectedId, network, ready]);

  useEffect(() => {
    if (located && ready) cameraRef.current.frame([located.user, located.nearest], 14.5);
  }, [located, ready]);

  // --- Hover -------------------------------------------------------------------

  const litKind = lit?.kind;
  const litId = lit?.id;
  const fromMap = hover !== null;
  useEffect(() => {
    const map = mapRef.current;
    const popup = popupRef.current;
    if (!map || !popup || !ready || !litKind || !litId) return;
    const feature = { source: litKind === "line" ? "net-lines" : "net-stations", id: litId };
    if (map.getSource(feature.source)) map.setFeatureState(feature, { hover: true });

    if (litKind === "station") {
      const station = propsRef.current.network?.stations.find((s) => s.id === litId);
      if (station) popup.setLngLat(toLngLat(station.location)).addTo(map);
    } else if (fromMap) {
      popup.setLngLat(pointerRef.current).addTo(map);
    }
    return () => {
      if (mapRef.current !== map) return;
      popup.remove();
      if (map.getSource(feature.source)) map.setFeatureState(feature, { hover: false });
    };
  }, [litKind, litId, fromMap, ready, styleVersion]);

  // --- Markers -----------------------------------------------------------------

  useEffect(() => {
    const map = mapRef.current;
    const lib = libRef.current;
    if (!map || !lib || !network || !ready) return;
    const place = (kind: "from" | "to" | "user", at: LatLng | undefined) => {
      const current = markersRef.current[kind];
      if (!at) {
        current?.remove();
        delete markersRef.current[kind];
      } else if (current) {
        current.setLngLat(toLngLat(at));
      } else {
        markersRef.current[kind] = new lib.Marker({
          element: markerElement(kind),
          anchor: kind === "to" ? "bottom" : "center",
        })
          .setLngLat(toLngLat(at))
          .addTo(map);
      }
    };
    const locationOf = (id: string | null) => network.stations.find((s) => s.id === id)?.location;
    place("user", located?.user);
    place("from", locationOf(fromId));
    place("to", locationOf(toId));
  }, [fromId, toId, located, network, ready]);

  // MapLibre gives its container `position: relative`, so it fills a positioned wrapper.
  return (
    <div className="absolute inset-0 bg-bg" role="region" aria-label={`Map of the ${props.city.metro} network`}>
      <div ref={containerRef} className="size-full" />
      <MapControls
        onZoom={(step) => mapRef.current?.zoomTo(mapRef.current.getZoom() + step, { duration: 250 })}
        onShowAll={() => showAll()}
        onLocate={props.onLocate}
      />
      {tooltipEl && lit && network && createPortal(<MapTooltip target={lit} network={network} />, tooltipEl)}
    </div>
  );
}
