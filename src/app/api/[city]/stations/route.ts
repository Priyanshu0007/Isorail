import type { NextRequest } from "next/server";
import { z } from "zod";

import { cityFrom, parseQuery } from "@/app/api/_lib/respond";
import { toStationSummary } from "@/lib/metro/network";
import { searchStations } from "@/lib/metro/search";

const Query = z.object({
  q: z.string().max(80).default(""),
  line: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(500).default(50),
});

/** `GET /api/{city}/stations?q=&line=&limit=` */
export async function GET(request: NextRequest, { params }: RouteContext<"/api/[city]/stations">) {
  const found = await cityFrom(params);
  if ("response" in found) return found.response;
  const query = parseQuery(request.nextUrl.searchParams, Query);
  if ("response" in query) return query.response;
  const { q, line, limit } = query.data;

  const summaries = found.city.map.stations.map(toStationSummary);
  const pool = line ? summaries.filter((s) => s.lineIds.includes(line)) : summaries;
  return Response.json({ stations: searchStations(pool, q, limit) });
}
