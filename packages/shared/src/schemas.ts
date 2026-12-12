import { z } from 'zod';

/**
 * Data model for a metro network.
 *
 * IDs are slugs unique within one network (e.g. station `rajiv-chowk`, line `yellow`).
 * Every API route is scoped by network id, so the same slug can exist in two cities.
 */

export const LatLngSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

/** Where a line's platform sits at a station. Drives the 3D view. */
export const PlatformLevelSchema = z.enum(['underground', 'at-grade', 'elevated']);

export const NetworkSchema = z.object({
  id: z.string(),
  name: z.string(),
  operator: z.string(),
  city: z.string(),
  /** ISO 3166-1 alpha-2 */
  country: z.string().length(2),
  timezone: z.string(),
  center: LatLngSchema,
});

export const LineSchema = z.object({
  id: z.string(),
  /** Short code shown on badges, e.g. "YL". */
  code: z.string(),
  name: z.string(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  /** Station ids in running order. */
  stationIds: z.array(z.string()).min(2),
  /** True when the last station connects back to the first. */
  isLoop: z.boolean().default(false),
});

export const PlatformSchema = z.object({
  lineId: z.string(),
  level: PlatformLevelSchema,
  /** Metres relative to street level: negative is underground, positive is elevated. */
  elevationM: z.number(),
});

export const StationSchema = z.object({
  id: z.string(),
  name: z.string(),
  location: LatLngSchema,
  /** One entry per line serving the station. More than one means an interchange. */
  platforms: z.array(PlatformSchema).min(1),
});

/** What a data source provides: the hand-curated or imported network. */
export const NetworkSourceSchema = z.object({
  network: NetworkSchema,
  lines: z.array(LineSchema),
  stations: z.array(StationSchema),
});

/** A track section between two adjacent stations on one line. Derived from the source. */
export const SegmentSchema = z.object({
  id: z.string(),
  lineId: z.string(),
  fromStationId: z.string(),
  toStationId: z.string(),
  distanceM: z.number(),
  durationS: z.number(),
});

export const BoundsSchema = z.object({
  minLat: z.number(),
  maxLat: z.number(),
  minLng: z.number(),
  maxLng: z.number(),
});

/** Everything a client needs to draw the network in 2D or 3D, in one cacheable payload. */
export const NetworkMapSchema = NetworkSourceSchema.extend({
  segments: z.array(SegmentSchema),
  bounds: BoundsSchema,
});

export const NetworkSummarySchema = NetworkSchema.extend({
  lineCount: z.number(),
  stationCount: z.number(),
});

export const RouteModeSchema = z.enum(['fastest', 'least-interchanges']);

export const RouteLegSchema = z.object({
  lineId: z.string(),
  /** Station ids ridden through, including the boarding and alighting stations. */
  stationIds: z.array(z.string()).min(2),
  distanceM: z.number(),
  durationS: z.number(),
});

export const RouteSchema = z.object({
  fromStationId: z.string(),
  toStationId: z.string(),
  mode: RouteModeSchema,
  legs: z.array(RouteLegSchema),
  interchanges: z.number(),
  distanceM: z.number(),
  /** Riding time plus interchange time. */
  durationS: z.number(),
});

export type LatLng = z.infer<typeof LatLngSchema>;
export type PlatformLevel = z.infer<typeof PlatformLevelSchema>;
export type Network = z.infer<typeof NetworkSchema>;
export type Line = z.infer<typeof LineSchema>;
export type Platform = z.infer<typeof PlatformSchema>;
export type Station = z.infer<typeof StationSchema>;
export type NetworkSource = z.infer<typeof NetworkSourceSchema>;
/** Source data as authored, before defaults (like `isLoop`) are applied. */
export type NetworkSourceInput = z.input<typeof NetworkSourceSchema>;
export type Segment = z.infer<typeof SegmentSchema>;
export type Bounds = z.infer<typeof BoundsSchema>;
export type NetworkMap = z.infer<typeof NetworkMapSchema>;
export type NetworkSummary = z.infer<typeof NetworkSummarySchema>;
export type RouteMode = z.infer<typeof RouteModeSchema>;
export type RouteLeg = z.infer<typeof RouteLegSchema>;
export type Route = z.infer<typeof RouteSchema>;
