// Turns API data into the GeoJSON the map draws.
import type { Feature, FeatureCollection } from "geojson";

import { shortName } from "@/lib/format";
import { journeyParts, journeyStations } from "@/lib/metro/journey-parts";
import type { Journey, LatLng, Line, NetworkResponse, Station, WalkLink } from "@/lib/metro/types";

import { buildTracks, partialPaths, type Coord, type Tracks } from "./track";

export const emptyFC = (): FeatureCollection => ({ type: "FeatureCollection", features: [] });
export const linesFC = (paths: Coord[][]): FeatureCollection => ({
  type: "FeatureCollection",
  features: paths
    .filter((p) => p.length > 1)
    .map((coordinates) => ({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates } })),
});
export const toLngLat = (p: LatLng): Coord => [p.lng, p.lat];

/** Wrapped ids, so a map expression can test membership with a substring search. */
export const lineToken = (lineId: string) => `|${lineId}|`;

export interface NetworkGeo {
  tracks: Tracks;
  lines: FeatureCollection;
  walks: FeatureCollection;
  stations: FeatureCollection;
  /** One point per line for its badge, where the line has most room. */
  badges: FeatureCollection;
}

export function networkGeo(network: NetworkResponse): NetworkGeo {
  const stationsById = new Map(network.stations.map((s) => [s.id, s]));
  const linesById = new Map(network.lines.map((l) => [l.id, l]));
  const termini = new Set(network.lines.flatMap((l) => [l.stationIds[0]!, l.stationIds.at(-1)!]));
  const tracks = buildTracks(network.lines, stationsById);

  const walkedTo = new Set(network.walks.flatMap((w) => [w.fromStationId, w.toStationId]));
  const isInterchange = (s: Station) => walkedTo.has(s.id) || new Set(s.platforms.map((p) => p.lineId)).size > 1;
  const named = network.stations
    .filter((s) => isInterchange(s) || termini.has(s.id))
    .map((s) => toLngLat(s.location));
  const spots = badgeSpots(network.lines, tracks, named);

  return {
    tracks,
    lines: {
      type: "FeatureCollection",
      features: network.lines.map((line) => ({
        type: "Feature",
        properties: { id: line.id, code: line.code, color: line.color },
        geometry: { type: "LineString", coordinates: tracks.line(line.id) },
      })),
    },
    walks: {
      type: "FeatureCollection",
      features: network.walks.map((w) => walkFeature(w, stationsById)),
    },
    badges: {
      type: "FeatureCollection",
      features: network.lines.map((line) => ({
        type: "Feature",
        properties: { id: line.id, code: line.code, color: line.color },
        geometry: { type: "Point", coordinates: spots.get(line.id) ?? named[0]! },
      })),
    },
    stations: {
      type: "FeatureCollection",
      features: network.stations.map((s) => {
        const lineIds = [...new Set(s.platforms.map((p) => p.lineId))];
        const interchange = isInterchange(s);
        return {
          type: "Feature",
          properties: {
            id: s.id,
            name: shortName(s.name),
            color: linesById.get(lineIds[0]!)?.color ?? "#888888",
            interchange,
            lines: lineIds.map(lineToken).join(""),
            // Lower ranks claim label space first: busiest interchanges, then termini.
            rank: interchange ? 10 - lineIds.length : termini.has(s.id) ? 10 : 20,
          },
          geometry: { type: "Point", coordinates: toLngLat(s.location) },
        };
      }),
    },
  };
}

const walkFeature = ({ fromStationId, toStationId }: WalkLink, stationsById: Map<string, Station>): Feature => ({
  type: "Feature",
  properties: {},
  geometry: {
    type: "LineString",
    coordinates: [fromStationId, toStationId].map((id) => toLngLat(stationsById.get(id)!.location)),
  },
});

/**
 * A spot for each line's badge: the middle of the section with the most room around it,
 * away from named stations, other lines and the badges already placed.
 */
function badgeSpots(lines: Line[], tracks: Tracks, named: Coord[]): Map<string, Coord> {
  const spots = new Map<string, Coord>();
  for (const line of lines) {
    const avoid = [
      ...named,
      ...spots.values(),
      ...lines.filter((l) => l.code !== line.code).flatMap((l) => tracks.line(l.id)),
    ];
    let best: { room: number; at: Coord } | null = null;
    for (let i = 1; i < line.stationIds.length; i++) {
      const path = tracks.through(line.id, [line.stationIds[i - 1]!, line.stationIds[i]!]);
      const at = path[path.length >> 1]!;
      const room = avoid.reduce((min, p) => Math.min(min, Math.hypot(p[0] - at[0], p[1] - at[1])), Infinity);
      if (!best || room > best.room) best = { room, at };
    }
    if (best) spots.set(line.id, best.at);
  }
  return spots;
}

export interface RouteGeo {
  /** The legs, drawn up to `fraction` of the whole trip. */
  legsAt: (fraction: number) => FeatureCollection;
  walks: FeatureCollection;
  stops: FeatureCollection;
  points: LatLng[];
}

export function routeGeo(network: NetworkResponse, tracks: Tracks, journey: Journey): RouteGeo {
  const stationsById = new Map(network.stations.map((s) => [s.id, s]));
  const linesById = new Map(network.lines.map((l) => [l.id, l]));
  const { nodes: changeIds } = journeyStations(journey);
  const paths = journey.legs.map((leg) => tracks.through(leg.lineId, leg.stationIds));

  const stops = new Map<string, Feature>();
  const points: LatLng[] = [];
  for (const leg of journeyParts(journey)) {
    for (const id of leg.stationIds) {
      if (stops.has(id)) continue;
      const station = stationsById.get(id)!;
      const isEnd = id === journey.fromStationId || id === journey.toStationId;
      points.push(station.location);
      stops.set(id, {
        type: "Feature",
        properties: {
          id,
          name: shortName(station.name),
          role: isEnd ? "end" : changeIds.has(id) ? "change" : "stop",
          color: (leg.kind === "ride" && linesById.get(leg.lineId)?.color) || "#888888",
        },
        geometry: { type: "Point", coordinates: toLngLat(station.location) },
      });
    }
  }

  return {
    points,
    walks: {
      type: "FeatureCollection",
      features: journey.walks.map((w) => walkFeature(w, stationsById)),
    },
    stops: { type: "FeatureCollection", features: [...stops.values()] },
    legsAt: (fraction) => ({
      type: "FeatureCollection",
      features: partialPaths(paths, fraction).flatMap((coordinates, i): Feature[] => {
        const line = linesById.get(journey.legs[i]!.lineId);
        if (coordinates.length < 2) return [];
        return [
          {
            type: "Feature",
            properties: { code: line?.code ?? "", color: line?.color ?? "#888888" },
            geometry: { type: "LineString", coordinates },
          },
        ];
      }),
    }),
  };
}

/**
 * True when a set of points runs more north–south than east–west. Names are wide, so a diagonal
 * counts too: beside it they stay clear of the track, above or below it they would lie across.
 */
export function runsNorthSouth(points: LatLng[]): boolean {
  const [[west, south], [east, north]] = lngLatBounds(points);
  return north - south > 0.7 * (east - west) * Math.cos((south * Math.PI) / 180);
}

export function lngLatBounds(points: LatLng[]): [Coord, Coord] {
  const lngs = points.map((p) => p.lng);
  const lats = points.map((p) => p.lat);
  return [
    [Math.min(...lngs), Math.min(...lats)],
    [Math.max(...lngs), Math.max(...lats)],
  ];
}
