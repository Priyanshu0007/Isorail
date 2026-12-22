import type { NextRequest } from "next/server";
import { z } from "zod";

import { cityFrom, parseQuery } from "@/app/api/_lib/respond";
import { haversineM } from "@/lib/metro/geo";
import { toStationSummary } from "@/lib/metro/network";
import type { NearbyStation } from "@/lib/metro/types";

const Query = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  limit: z.coerce.number().int().min(1).max(20).default(5),
});

/** `GET /api/{city}/stations/nearby?lat=&lng=&limit=`: closest stations, nearest first. */
export async function GET(request: NextRequest, { params }: RouteContext<"/api/[city]/stations/nearby">) {
  const found = await cityFrom(params);
  if ("response" in found) return found.response;
  const query = parseQuery(request.nextUrl.searchParams, Query);
  if ("response" in query) return query.response;
  const { lat, lng, limit } = query.data;

  const stations: NearbyStation[] = found.city.map.stations
    .map((s) => ({
      ...toStationSummary(s),
      distanceM: Math.round(haversineM({ lat, lng }, s.location)),
    }))
    .sort((a, b) => a.distanceM - b.distanceM)
    .slice(0, limit);
  return Response.json({ stations });
}
