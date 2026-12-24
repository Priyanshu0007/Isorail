// The metro's own layers, drawn over the basemap. Colours come from the design
// tokens, so this runs again whenever the light/dark style changes.
import type { ExpressionSpecification, Map as MapLibreMap, StyleSpecification } from "maplibre-gl";

import { inkOn } from "@/lib/format";
import { emptyFC, lineToken } from "./map-geo";

const GLYPHS = "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf";
const PLACE_LABEL = /^(airport|label_|place_|poi)/;

export const STATION_HIT = "net-station-hit";
export const LINE_HIT = "net-line-hit";
export const ROUTE_STOP = "route-stop";

/** A plain background for when the street map can't load: the metro still draws. */
export const blankStyle = (): StyleSpecification => ({
  version: 8,
  glyphs: GLYPHS,
  sources: {},
  layers: [{ id: "background", type: "background", paint: { "background-color": cssVar("--bg") } }],
});

export function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

type Anchors = ("left" | "right" | "top" | "bottom" | "top-left" | "bottom-right")[];
const ANYWHERE: Anchors = ["left", "right", "top", "bottom"];
/** Names beside a focused line, not on top of it. */
const BESIDE: Record<"northSouth" | "eastWest", Anchors> = {
  northSouth: ["left", "right"],
  eastWest: ["bottom", "top", "top-left", "bottom-right"],
};

const byZoom = (...stops: unknown[]): ExpressionSpecification =>
  ["interpolate", ["linear"], ["zoom"], ...stops] as unknown as ExpressionSpecification;
const whenHovered = (on: number, off: unknown) => ["case", ["boolean", ["feature-state", "hover"], false], on, off];
const forInterchange = (yes: number, no: number) => ["case", ["get", "interchange"], yes, no];

function canvas(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void): ImageData {
  const scale = 2;
  const el = document.createElement("canvas");
  el.width = width * scale;
  el.height = height * scale;
  const ctx = el.getContext("2d")!;
  ctx.scale(scale, scale);
  draw(ctx);
  return ctx.getImageData(0, 0, el.width, el.height);
}

/** Line badges and direction arrows, made on demand: `badge:YL:#F6D71A`, `arrow:#F6D71A`. */
export function provideImages(map: MapLibreMap) {
  map.setMissingStyleImageResolver((id) => {
    const [kind, ...rest] = id.split(":");
    if (map.hasImage(id)) return;
    if (kind === "badge") {
      const [code, color] = rest as [string, string];
      const image = canvas(30, 20, (ctx) => {
        ctx.beginPath();
        ctx.roundRect(1, 1, 28, 18, 6);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = cssVar("--surface");
        ctx.stroke();
        ctx.fillStyle = inkOn(color);
        ctx.font = `600 11px ${getComputedStyle(document.body).fontFamily}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(code, 15, 10.5);
      });
      map.addImage(id, image, { pixelRatio: 2 });
    } else if (kind === "arrow") {
      const image = canvas(10, 10, (ctx) => {
        ctx.beginPath();
        ctx.moveTo(3.5, 2);
        ctx.lineTo(6.5, 5);
        ctx.lineTo(3.5, 8);
        ctx.lineWidth = 1.75;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.strokeStyle = inkOn(rest[0]!);
        ctx.stroke();
      });
      map.addImage(id, image, { pixelRatio: 2 });
    }
  });
}

/** The dark street map paints motorways and runways pure black, which reads as heavier than the metro. */
function softenDarkRoads(map: MapLibreMap) {
  if (!window.matchMedia("(prefers-color-scheme: dark)").matches) return;
  const road = cssVar("--surface-2");
  for (const id of ["highway_motorway_inner", "aeroway-runway"]) {
    if (map.getLayer(id)) map.setPaintProperty(id, "line-color", road);
  }
  if (map.getLayer("aeroway-area")) map.setPaintProperty("aeroway-area", "fill-color", cssVar("--surface"));
}

export function addMetroLayers(map: MapLibreMap) {
  softenDarkRoads(map);
  const surface = cssVar("--surface");
  const ink = cssVar("--ink");
  const accent = cssVar("--accent");
  const round = { "line-cap": "round", "line-join": "round" } as const;
  const badge: ExpressionSpecification = ["concat", "badge:", ["get", "code"], ":", ["get", "color"]];

  // Metro lines cover roads and road names but stay under place names, which are
  // quietened so station names win.
  const placeLabels = map.getStyle().layers.filter((l) => l.type === "symbol" && PLACE_LABEL.test(l.id));
  for (const layer of placeLabels) map.setPaintProperty(layer.id, "text-opacity", 0.55);
  const under = placeLabels[0]?.id;

  for (const id of ["net-lines", "net-walks", "net-stations", "net-badges"]) {
    if (!map.getSource(id)) map.addSource(id, { type: "geojson", data: emptyFC(), promoteId: "id" });
  }
  for (const id of ["route-legs", "route-walks", "route-ridden", "route-stops"]) {
    if (!map.getSource(id)) map.addSource(id, { type: "geojson", data: emptyFC() });
  }

  // --- Network -------------------------------------------------------------

  map.addLayer(
    {
      id: "net-line-casing",
      type: "line",
      source: "net-lines",
      layout: round,
      paint: {
        "line-color": surface,
        "line-width": byZoom(9, whenHovered(7, 4.5), 11, whenHovered(10, 7), 13, whenHovered(13, 10), 16, 15),
      },
    },
    under,
  );
  map.addLayer(
    {
      id: "net-line",
      type: "line",
      source: "net-lines",
      layout: round,
      paint: {
        "line-color": ["get", "color"],
        "line-width": byZoom(9, whenHovered(4.5, 2.4), 11, whenHovered(6.5, 4), 13, whenHovered(9, 6), 16, 10),
      },
    },
    under,
  );
  // Walks between stations, dotted. Zoomed out, the two stations touch and need nothing between them.
  const dots = (id: string, source: string, color: string) =>
    map.addLayer({
      id,
      type: "line",
      source,
      minzoom: 11.5,
      layout: { "line-cap": "round" },
      paint: { "line-color": color, "line-width": byZoom(12, 2.5, 14, 4, 16, 6), "line-dasharray": [0, 1.8] },
    });
  dots("net-walk", "net-walks", cssVar("--ink-2"));
  // Invisible, finger-sized targets for lines and stations.
  map.addLayer({
    id: LINE_HIT,
    type: "line",
    source: "net-lines",
    paint: { "line-width": 18, "line-opacity": 0 },
  });
  map.addLayer({
    id: "net-station",
    type: "circle",
    source: "net-stations",
    paint: {
      "circle-radius": byZoom(
        9, whenHovered(5, forInterchange(2.8, 1)),
        11, whenHovered(7, forInterchange(4.5, 2)),
        13, whenHovered(9, forInterchange(6.5, 3.8)),
        16, whenHovered(12, forInterchange(9, 6)),
      ),
      "circle-color": surface,
      "circle-stroke-color": ["case", ["get", "interchange"], ink, ["get", "color"]],
      "circle-stroke-width": byZoom(9, forInterchange(1.4, 0.6), 11, forInterchange(2, 1.2), 14, 2.4),
    },
  });
  map.addLayer({
    id: STATION_HIT,
    type: "circle",
    source: "net-stations",
    paint: { "circle-radius": byZoom(9, 6, 11, 10, 13, 14), "circle-opacity": 0 },
  });
  map.addLayer({
    id: "net-label",
    type: "symbol",
    source: "net-stations",
    layout: {
      "text-field": ["get", "name"],
      "text-font": ["Noto Sans Regular"],
      "text-size": byZoom(9, 10.5, 11, 11.5, 14, 13),
      "text-variable-anchor": ANYWHERE,
      "text-radial-offset": 0.9,
      "text-justify": "auto",
      "text-max-width": 9,
      "text-padding": 4,
      "symbol-sort-key": ["get", "rank"],
    },
    paint: { "text-color": ink, "text-halo-color": surface, "text-halo-width": 1.6 },
  });

  // Badges come after the names: later layers claim space first, and a line must never be
  // identified by its colour alone. One fixed badge per line, then repeats once zoomed in.
  map.addLayer({
    id: "net-badge",
    type: "symbol",
    source: "net-badges",
    maxzoom: 12,
    layout: { "icon-image": badge, "icon-padding": 3 },
  });
  map.addLayer({
    id: "net-badge-repeat",
    type: "symbol",
    source: "net-lines",
    minzoom: 12,
    layout: {
      "symbol-placement": "line",
      "symbol-spacing": 520,
      "icon-image": badge,
      "icon-rotation-alignment": "viewport",
      "icon-padding": 6,
    },
  });

  // --- Chosen route ----------------------------------------------------------

  map.addLayer({
    id: "route-casing",
    type: "line",
    source: "route-legs",
    layout: round,
    paint: { "line-color": surface, "line-width": byZoom(9, 8, 13, 13, 16, 18) },
  });
  map.addLayer({
    id: "route-line",
    type: "line",
    source: "route-legs",
    layout: round,
    paint: { "line-color": ["get", "color"], "line-width": byZoom(9, 5, 13, 8.5, 16, 12) },
  });
  dots("route-walk", "route-walks", ink);
  // On a trip under way, the track behind the rider steps back.
  map.addLayer({
    id: "route-ridden",
    type: "line",
    source: "route-ridden",
    layout: round,
    paint: { "line-color": surface, "line-opacity": 0.68, "line-width": byZoom(9, 6, 13, 9.5, 16, 13) },
  });
  map.addLayer({
    id: ROUTE_STOP,
    type: "circle",
    source: "route-stops",
    paint: {
      "circle-radius": byZoom(
        9, ["match", ["get", "role"], "stop", 1.4, 4.5],
        13, ["match", ["get", "role"], "stop", 3.4, 7],
        16, ["match", ["get", "role"], "stop", 5.5, 10],
      ),
      "circle-color": surface,
      "circle-stroke-color": ["match", ["get", "role"], "stop", ["get", "color"], ink],
      "circle-stroke-width": ["match", ["get", "role"], "stop", 1, 2.6],
    },
  });
  map.addLayer({
    id: "route-label",
    type: "symbol",
    source: "route-stops",
    layout: {
      "text-field": ["get", "name"],
      "text-font": [
        "case", ["==", ["get", "role"], "stop"],
        ["literal", ["Noto Sans Regular"]],
        ["literal", ["Noto Sans Bold"]],
      ],
      "text-size": ["match", ["get", "role"], "stop", 11.5, 13],
      // Never to the left of a station: on a phone, that side runs off the screen.
      "text-variable-anchor": ["left", "top", "bottom"],
      "text-radial-offset": 1.1,
      "text-justify": "auto",
      "text-max-width": 10,
      "text-padding": 2,
      "symbol-sort-key": ["match", ["get", "role"], "end", 0, "change", 1, 2],
    },
    paint: { "text-color": ink, "text-halo-color": surface, "text-halo-width": 2 },
  });
  // Which way the train runs, and which line it is.
  map.addLayer(
    {
      id: "route-arrow",
      type: "symbol",
      source: "route-legs",
      minzoom: 11,
      layout: {
        "symbol-placement": "line",
        "symbol-spacing": 44,
        "icon-image": ["concat", "arrow:", ["get", "color"]],
        "icon-allow-overlap": true,
        "icon-ignore-placement": true,
      },
    },
    ROUTE_STOP,
  );
  map.addLayer({
    id: "route-badge",
    type: "symbol",
    source: "route-legs",
    layout: {
      "symbol-placement": "line-center",
      "icon-image": badge,
      "icon-rotation-alignment": "viewport",
    },
  });

  map.addLayer({
    id: "selected-station",
    type: "circle",
    source: "net-stations",
    filter: ["==", ["get", "id"], ""],
    paint: {
      "circle-radius": byZoom(9, 9, 13, 12, 16, 15),
      "circle-color": "transparent",
      "circle-stroke-color": accent,
      "circle-stroke-width": 3,
    },
  });
}

interface Emphasis {
  route: boolean;
  lineId: string | null;
  /** Which way the focused line mostly runs. */
  northSouth: boolean;
  /** Name every station at any zoom, for a network with room for it. */
  nameAll: boolean;
}

/** Fades everything but the chosen route, or everything but one line. */
export function emphasise(map: MapLibreMap, { route, lineId, northSouth, nameAll }: Emphasis) {
  const onLine: ExpressionSpecification = ["==", ["get", "id"], lineId ?? ""];
  const atLine: ExpressionSpecification = ["in", lineToken(lineId ?? ""), ["get", "lines"]];
  const pick = (test: ExpressionSpecification, faded: number): ExpressionSpecification | number =>
    lineId ? ["case", test, 1, faded] : 1;

  map.setPaintProperty("net-line", "line-opacity", route ? 0.18 : pick(onLine, 0.16));
  map.setPaintProperty("net-line-casing", "line-opacity", route ? 0 : pick(onLine, 0));
  map.setPaintProperty("net-walk", "line-opacity", route || lineId ? 0.3 : 1);
  for (const property of ["circle-opacity", "circle-stroke-opacity"] as const) {
    map.setPaintProperty("net-station", property, route ? 0.3 : pick(atLine, 0.2));
  }
  for (const id of ["net-badge", "net-badge-repeat"]) {
    map.setFilter(id, lineId ? onLine : null);
    // One badge is enough on a focused line, where the repeats would hide station names.
    const hidden = route || (lineId && id === "net-badge-repeat");
    map.setLayoutProperty(id, "visibility", hidden ? "none" : "visible");
  }
  map.setLayoutProperty("net-label", "visibility", route ? "none" : "visible");
  map.setLayoutProperty(
    "net-label",
    "text-variable-anchor",
    lineId ? BESIDE[northSouth ? "northSouth" : "eastWest"] : ANYWHERE,
  );
  const allFrom = nameAll ? 0 : 12;
  map.setFilter("route-label", ["any", ["!=", ["get", "role"], "stop"], [">=", ["zoom"], allFrom]]);
  // Every name on a focused line; otherwise interchanges and termini first, the rest closer in.
  map.setFilter(
    "net-label",
    lineId ? atLine : ["any", ["<=", ["get", "rank"], 10], [">=", ["zoom"], allFrom]],
  );
}
