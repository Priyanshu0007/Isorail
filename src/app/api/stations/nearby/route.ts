import type { NextRequest } from "next/server";
import { z } from "zod";

import { parseQuery } from "@/app/api/_lib/respond";
import { haversineM } from "@/lib/metro/geo";
import { getNetwork, toStationSummary } from "@/lib/metro/network";
import type { NearbyStation } from "@/lib/metro/types";

const Query = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  limit: z.coerce.number().int().min(1).max(20).default(5),
});

/** `GET /api/stations/nearby?lat=&lng=&limit=`: closest stations, nearest first. */
export async function GET(request: NextRequest) {
  const query = parseQuery(request.nextUrl.searchParams, Query);
  if ("response" in query) return query.response;
  const { lat, lng, limit } = query.data;

  const stations: NearbyStation[] = getNetwork()
    .stations.map((s) => ({
      ...toStationSummary(s),
      distanceM: Math.round(haversineM({ lat, lng }, s.location)),
    }))
    .sort((a, b) => a.distanceM - b.distanceM)
    .slice(0, limit);
  return Response.json({ stations });
}
