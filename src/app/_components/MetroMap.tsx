"use client";

import "maplibre-gl/dist/maplibre-gl.css";

import type { FeatureCollection, Point } from "geojson";
import type {
  ExpressionSpecification,
  GeoJSONSource,
  LngLatBoundsLike,
  Map as MapLibreMap,
  MapLayerMouseEvent,
  Marker,
  PaddingOptions,
} from "maplibre-gl";
import { useEffect, useRef, useState } from "react";

import type { Journey, LatLng, NetworkResponse } from "@/lib/metro/types";

interface MetroMapProps {
  network: NetworkResponse | null;
  journey: Journey | null;
  fromId: string | null;
  toId: string | null;
  selectedId: string | null;
  focusLineId: string | null;
  /** Space the floating panels cover, so the camera frames what is left. */
  getPadding: () => PaddingOptions;
  onStationClick: (stationId: string) => void;
  onBackgroundClick: () => void;
}

const STYLE_URL = {
  light: "https://tiles.openfreemap.org/styles/positron",
  dark: "https://tiles.openfreemap.org/styles/dark",
};
const DELHI: [number, number] = [77.2197, 28.6328];
const STATION_LAYERS = ["net-station-hit", "route-stop"];

type Scheme = keyof typeof STYLE_URL;
type FC = FeatureCollection;

const emptyFC = (): FC => ({ type: "FeatureCollection", features: [] });
const toLngLat = (p: LatLng): [number, number] => [p.lng, p.lat];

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

function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function networkGeo(network: NetworkResponse) {
  const stationsById = new Map(network.stations.map((s) => [s.id, s]));
  const colorOf = new Map(network.lines.map((l) => [l.id, l.color]));
  const lines: FC = {
    type: "FeatureCollection",
    features: network.lines.map((line) => ({
      type: "Feature",
      properties: { id: line.id, color: line.color },
      geometry: {
        type: "LineString",
        coordinates: line.stationIds.map((id) => toLngLat(stationsById.get(id)!.location)),
      },
    })),
  };
  const stations: FC = {
    type: "FeatureCollection",
    features: network.stations.map((s) => {
      const lineIds = [...new Set(s.platforms.map((p) => p.lineId))];
      return {
        type: "Feature",
        properties: {
          id: s.id,
          name: s.name,
          color: colorOf.get(lineIds[0]!) ?? "#888888",
          interchange: lineIds.length > 1,
        },
        geometry: { type: "Point", coordinates: toLngLat(s.location) },
      };
    }),
  };
  return { lines, stations };
}

function journeyGeo(network: NetworkResponse, journey: Journey | null) {
  if (!journey || journey.legs.length === 0) return { legs: emptyFC(), stops: emptyFC() };
  const stationsById = new Map(network.stations.map((s) => [s.id, s]));
  const colorOf = new Map(network.lines.map((l) => [l.id, l.color]));
  const changeIds = new Set(journey.legs.slice(1).map((l) => l.stationIds[0]!));

  const legs: FC = {
    type: "FeatureCollection",
    features: journey.legs.map((leg) => ({
      type: "Feature",
      properties: { color: colorOf.get(leg.lineId) ?? "#888888" },
      geometry: {
        type: "LineString",
        coordinates: leg.stationIds.map((id) => toLngLat(stationsById.get(id)!.location)),
      },
    })),
  };

  const seen = new Set<string>();
  const stops: FC = { type: "FeatureCollection", features: [] };
  for (const leg of journey.legs) {
    for (const id of leg.stationIds) {
      if (seen.has(id)) continue;
      seen.add(id);
      const station = stationsById.get(id)!;
      const role =
        id === journey.fromStationId || id === journey.toStationId
          ? "end"
          : changeIds.has(id)
            ? "change"
            : "stop";
      stops.features.push({
        type: "Feature",
        properties: { id, name: station.name, role, color: colorOf.get(leg.lineId) ?? "#888888" },
        geometry: { type: "Point", coordinates: toLngLat(station.location) },
      });
    }
  }
  return { legs, stops };
}

function boundsOf(points: LatLng[]): LngLatBoundsLike {
  const lngs = points.map((p) => p.lng);
  const lats = points.map((p) => p.lat);
  return [
    [Math.min(...lngs), Math.min(...lats)],
    [Math.max(...lngs), Math.max(...lats)],
  ];
}

function addOverlay(map: MapLibreMap) {
  const surface = cssVar("--surface") || "#ffffff";
  const ink = cssVar("--ink") || "#14181d";
  // Metro lines draw above every road layer, road name and shield, and below the
  // place labels (positron: airport/label_*, dark: place_*). Undefined = top of style.
  const firstPlaceLabel = map
    .getStyle()
    .layers.find((l) => l.type === "symbol" && /^(airport|label_|place_|poi)/.test(l.id))?.id;
  const zoomed = (stops: number[]): ExpressionSpecification =>
    ["interpolate", ["exponential", 1.4], ["zoom"], ...stops] as ExpressionSpecification;

  for (const id of ["net-lines", "net-stations", "route-legs", "route-stops"]) {
    if (!map.getSource(id)) map.addSource(id, { type: "geojson", data: emptyFC() });
  }

  // Network lines sit over roads and under the basemap's place labels.
  map.addLayer(
    {
      id: "net-line-casing",
      type: "line",
      source: "net-lines",
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": surface, "line-width": zoomed([9, 3, 13, 7, 16, 11]) },
    },
    firstPlaceLabel,
  );
  map.addLayer(
    {
      id: "net-line",
      type: "line",
      source: "net-lines",
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": ["get", "color"], "line-width": zoomed([9, 1.6, 13, 4, 16, 7]) },
    },
    firstPlaceLabel,
  );

  map.addLayer({
    id: "net-station",
    type: "circle",
    source: "net-stations",
    paint: {
      "circle-radius": [
        "interpolate", ["linear"], ["zoom"],
        9, ["case", ["get", "interchange"], 2.6, 1.2],
        12, ["case", ["get", "interchange"], 5, 3.2],
        15, ["case", ["get", "interchange"], 8, 5.5],
      ],
      "circle-color": surface,
      "circle-stroke-color": ["case", ["get", "interchange"], ink, ["get", "color"]],
      "circle-stroke-width": zoomed([9, 1, 13, 1.8, 16, 2.5]),
    },
  });
  // Invisible, finger-sized hit target for tapping stations.
  map.addLayer({
    id: "net-station-hit",
    type: "circle",
    source: "net-stations",
    paint: { "circle-radius": 12, "circle-opacity": 0 },
  });
  map.addLayer({
    id: "net-label",
    type: "symbol",
    source: "net-stations",
    minzoom: 10.5,
    filter: ["any", ["get", "interchange"], [">=", ["zoom"], 12.5]],
    layout: {
      "text-field": ["get", "name"],
      "text-font": ["Noto Sans Regular"],
      "text-size": zoomed([10.5, 10.5, 14, 12.5]),
      "text-variable-anchor": ["left", "right", "top", "bottom"],
      "text-radial-offset": 0.9,
      "text-justify": "auto",
      "text-max-width": 9,
      "text-padding": 4,
    },
    paint: {
      "text-color": ink,
      "text-halo-color": surface,
      "text-halo-width": 1.6,
    },
  });

  map.addLayer({
    id: "route-casing",
    type: "line",
    source: "route-legs",
    layout: { "line-cap": "round", "line-join": "round" },
    paint: { "line-color": surface, "line-width": zoomed([9, 7, 13, 12, 16, 17]) },
  });
  map.addLayer({
    id: "route-line",
    type: "line",
    source: "route-legs",
    layout: { "line-cap": "round", "line-join": "round" },
    paint: { "line-color": ["get", "color"], "line-width": zoomed([9, 4, 13, 7.5, 16, 11]) },
  });
  map.addLayer({
    id: "route-stop",
    type: "circle",
    source: "route-stops",
    paint: {
      "circle-radius": [
        "interpolate", ["linear"], ["zoom"],
        9, ["match", ["get", "role"], "stop", 1.6, 4],
        13, ["match", ["get", "role"], "stop", 3.6, 6.5],
        16, ["match", ["get", "role"], "stop", 5.5, 9],
      ],
      "circle-color": surface,
      "circle-stroke-color": ["match", ["get", "role"], "stop", ["get", "color"], ink],
      "circle-stroke-width": ["match", ["get", "role"], "stop", 1.6, 2.6],
    },
  });
  map.addLayer({
    id: "route-label",
    type: "symbol",
    source: "route-stops",
    filter: ["any", ["!=", ["get", "role"], "stop"], [">=", ["zoom"], 12.5]],
    layout: {
      "text-field": ["get", "name"],
      "text-font": [
        "case", ["==", ["get", "role"], "stop"],
        ["literal", ["Noto Sans Regular"]],
        ["literal", ["Noto Sans Bold"]],
      ],
      "text-size": ["match", ["get", "role"], "stop", 11.5, 13],
      "text-variable-anchor": ["left", "right", "top", "bottom"],
      "text-radial-offset": 1.1,
      "text-justify": "auto",
      "text-max-width": 10,
      "text-padding": 2,
    },
    paint: { "text-color": ink, "text-halo-color": surface, "text-halo-width": 2 },
  });

  map.addLayer({
    id: "selected-station",
    type: "circle",
    source: "net-stations",
    filter: ["==", ["get", "id"], ""],
    paint: {
      "circle-radius": zoomed([9, 9, 13, 12, 16, 15]),
      "circle-color": "transparent",
      "circle-stroke-color": cssVar("--accent") || "#1d58d0",
      "circle-stroke-width": 3,
    },
  });
}

function markerElement(kind: "from" | "to"): HTMLElement {
  const el = document.createElement("div");
  el.setAttribute("aria-hidden", "true");
  el.innerHTML =
    kind === "from"
      ? `<div style="width:18px;height:18px;border-radius:9999px;background:var(--surface);border:5px solid var(--accent);box-shadow:var(--shadow-float)"></div>`
      : `<svg width="30" height="38" viewBox="0 0 30 38" style="filter:drop-shadow(0 2px 3px rgb(0 0 0 / .3))"><path d="M15 37s12-12.2 12-22A12 12 0 0 0 3 15c0 9.8 12 22 12 22Z" fill="var(--ink)" stroke="var(--surface)" stroke-width="2"/><circle cx="15" cy="15" r="4.5" fill="var(--surface)"/></svg>`;
  return el;
}

export function MetroMap(props: MetroMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const libRef = useRef<typeof import("maplibre-gl") | null>(null);
  const markersRef = useRef<{ from?: Marker; to?: Marker }>({});
  const propsRef = useRef(props);
  const [styleVersion, setStyleVersion] = useState(0);
  const scheme = useColorScheme();
  const schemeRef = useRef(scheme);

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

      map = new lib.Map({
        container: containerRef.current,
        style: STYLE_URL[schemeRef.current],
        center: DELHI,
        zoom: 10,
        minZoom: 8,
        maxZoom: 17,
        attributionControl: { compact: true },
        dragRotate: false,
        pitchWithRotate: false,
      });
      map.touchZoomRotate.disableRotation();
      map.addControl(new lib.NavigationControl({ showCompass: false }), "bottom-right");
      map.on("style.load", () => {
        addOverlay(map!);
        setStyleVersion((v) => v + 1);
      });

      const pick = (e: MapLayerMouseEvent) => {
        const id = e.features?.[0]?.properties?.id;
        if (typeof id === "string") propsRef.current.onStationClick(id);
      };
      for (const layer of STATION_LAYERS) {
        map.on("click", layer, pick);
        map.on("mouseenter", layer, () => (map!.getCanvas().style.cursor = "pointer"));
        map.on("mouseleave", layer, () => (map!.getCanvas().style.cursor = ""));
      }
      map.on("click", (e) => {
        const hits = map!.queryRenderedFeatures(e.point, {
          layers: STATION_LAYERS.filter((l) => map!.getLayer(l)),
        });
        if (hits.length === 0) propsRef.current.onBackgroundClick();
      });
      mapRef.current = map;
    })();

    return () => {
      cancelled = true;
      map?.remove();
      mapRef.current = null;
    };
  }, []);

  // Follow the system light/dark setting.
  useEffect(() => {
    if (schemeRef.current === scheme) return;
    schemeRef.current = scheme;
    mapRef.current?.setStyle(STYLE_URL[scheme], { diff: false });
  }, [scheme]);

  const { network, journey, fromId, toId, selectedId, focusLineId } = props;

  // Network data.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !network || styleVersion === 0) return;
    const { lines, stations } = networkGeo(network);
    (map.getSource("net-lines") as GeoJSONSource).setData(lines);
    (map.getSource("net-stations") as GeoJSONSource).setData(stations);
  }, [network, styleVersion]);

  // Frame the whole network once it first arrives.
  const framedRef = useRef(false);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !network || styleVersion === 0 || framedRef.current) return;
    framedRef.current = true;
    if (journey) return;
    // A phone is too narrow for the whole NCR network to be legible: open on central Delhi.
    if (window.innerWidth < 768) {
      map.jumpTo({ center: DELHI, zoom: 10.6, padding: propsRef.current.getPadding() });
      return;
    }
    const b = network.bounds;
    map.fitBounds(
      [
        [b.minLng, b.minLat],
        [b.maxLng, b.maxLat],
      ],
      { padding: propsRef.current.getPadding(), duration: 0, maxZoom: 11 },
    );
  }, [network, journey, styleVersion]);

  // Journey route, dimming and camera.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !network || styleVersion === 0) return;
    const { legs, stops } = journeyGeo(network, journey);
    (map.getSource("route-legs") as GeoJSONSource).setData(legs);
    (map.getSource("route-stops") as GeoJSONSource).setData(stops);

    const hasRoute = legs.features.length > 0;
    const lineOpacity: ExpressionSpecification | number = hasRoute
      ? 0.18
      : focusLineId
        ? ["case", ["==", ["get", "id"], focusLineId], 1, 0.15]
        : 1;
    map.setPaintProperty("net-line", "line-opacity", lineOpacity);
    map.setPaintProperty("net-line-casing", "line-opacity", hasRoute ? 0 : 1);
    map.setPaintProperty("net-station", "circle-opacity", hasRoute ? 0.35 : 1);
    map.setPaintProperty("net-station", "circle-stroke-opacity", hasRoute ? 0.35 : 1);
    map.setLayoutProperty("net-label", "visibility", hasRoute ? "none" : "visible");

    if (hasRoute) {
      const points = stops.features.map((f) => {
        const [lng, lat] = (f.geometry as Point).coordinates as [number, number];
        return { lat, lng };
      });
      map.fitBounds(boundsOf(points), {
        padding: propsRef.current.getPadding(),
        maxZoom: 14,
        duration: 700,
      });
    } else if (focusLineId) {
      const line = network.lines.find((l) => l.id === focusLineId);
      const byId = new Map(network.stations.map((s) => [s.id, s.location]));
      if (line) {
        map.fitBounds(boundsOf(line.stationIds.map((id) => byId.get(id)!)), {
          padding: propsRef.current.getPadding(),
          maxZoom: 13,
          duration: 700,
        });
      }
    }
  }, [network, journey, focusLineId, styleVersion]);

  // Selected station ring.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || styleVersion === 0) return;
    map.setFilter("selected-station", ["==", ["get", "id"], selectedId ?? ""]);
    if (selectedId && network) {
      const station = network.stations.find((s) => s.id === selectedId);
      if (station && !map.getBounds().contains(toLngLat(station.location))) {
        map.easeTo({ center: toLngLat(station.location), duration: 500 });
      }
    }
  }, [selectedId, network, styleVersion]);

  // Start and destination markers.
  useEffect(() => {
    const map = mapRef.current;
    const lib = libRef.current;
    if (!map || !lib || !network || styleVersion === 0) return;
    const place = (kind: "from" | "to", id: string | null) => {
      const station = id ? network.stations.find((s) => s.id === id) : undefined;
      const current = markersRef.current[kind];
      if (!station) {
        current?.remove();
        markersRef.current[kind] = undefined;
        return;
      }
      if (current) current.setLngLat(toLngLat(station.location));
      else
        markersRef.current[kind] = new lib.Marker({
          element: markerElement(kind),
          anchor: kind === "to" ? "bottom" : "center",
        })
          .setLngLat(toLngLat(station.location))
          .addTo(map);
    };
    place("from", fromId);
    place("to", toId);
  }, [fromId, toId, network, styleVersion]);

  // MapLibre gives its container `position: relative`, so it fills a positioned wrapper.
  return (
    <div className="absolute inset-0 bg-bg" role="region" aria-label="Map of the Delhi Metro network">
      <div ref={containerRef} className="size-full" />
    </div>
  );
}
