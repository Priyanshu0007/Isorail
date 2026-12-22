// Response shapes of DMRC's website backend (https://backend.delhimetrorail.com/api/v2/en/...).
// The API is undocumented, so every response is validated and only the fields we use are kept.
import "server-only";

import { z } from "zod";

const Coordinate = z
  .union([z.string(), z.number()])
  .nullish()
  .transform((v) => {
    if (v === null || v === undefined || v === "") return null;
    const n = typeof v === "number" ? v : Number.parseFloat(v);
    return Number.isFinite(n) ? n : null;
  });

/** `GET /line_list` */
export const DmrcLineSchema = z.object({
  id: z.number(),
  name: z.string(),
  line_color: z.string(),
  line_code: z.string(),
  primary_color_code: z.string(),
  start_station: z.string(),
  end_station: z.string(),
  show_in_frontend: z.boolean().default(true),
  status: z.string().nullish(),
});
export const DmrcLineListSchema = z.array(DmrcLineSchema);

/** `GET /station_by_line/:lineCode` (stations in running order) */
export const DmrcLineStationSchema = z.object({
  id: z.number(),
  station_name: z.string(),
  station_code: z.string(),
  interchange: z.boolean().nullish(),
  status: z.string().nullish(),
});
export const DmrcLineStationListSchema = z.array(DmrcLineStationSchema);

const DmrcStationRefSchema = z.object({
  id: z.number(),
  station_name: z.string(),
  station_code: z.string(),
});

/** DMRC sends `""` instead of null at the ends of a line. */
const DmrcNeighbourSchema = z
  .union([DmrcStationRefSchema, z.literal("")])
  .nullish()
  .transform((v) => (v ? v : null));

const DmrcNeighboursSchema = z.object({
  line_id: z.number(),
  prev_station: DmrcNeighbourSchema,
  next_station: DmrcNeighbourSchema,
});

/** `GET /station/:stationCode` */
export const DmrcStationSchema = z.object({
  id: z.number(),
  station_code: z.string(),
  station_name: z.string(),
  station_type: z.string().nullish(),
  interchange: z.boolean().nullish(),
  latitude: Coordinate,
  longitude: Coordinate,
  /** One `{ "Line 2": [...] }` object per line; a station on a branch has several entries for one line. */
  prev_next_stations: z.array(z.record(z.string(), z.array(DmrcNeighboursSchema))).nullish().transform((v) => v ?? []),
  opening_time: z.string().nullish(),
  closing_time: z.string().nullish(),
});

/** `GET /station_route/:from/:to/:mode/:datetime` */
export const DmrcRouteSchema = z.object({
  stations: z.number(),
  from: z.string(),
  to: z.string(),
  total_time: z.string(),
  fare: z.number(),
  route: z.array(
    z.object({
      line: z.string(),
      line_no: z.number(),
      path: z.array(z.object({ name: z.string() })),
      path_time: z.string(),
      /** Segments as `FROMCODE-TOCODE`. */
      "map-path": z.array(z.string()).nullish(),
      station_interchange_time: z.number().nullish(),
      start: z.string(),
      end: z.string(),
      towards_station: z.string().nullish(),
      platform_name: z.string().nullish(),
    }),
  ),
});

export type DmrcLine = z.infer<typeof DmrcLineSchema>;
export type DmrcLineStation = z.infer<typeof DmrcLineStationSchema>;
export type DmrcStation = z.infer<typeof DmrcStationSchema>;
export type DmrcRoute = z.infer<typeof DmrcRouteSchema>;
