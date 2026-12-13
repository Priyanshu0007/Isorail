import type { NextRequest } from "next/server";
import { z } from "zod";

import { parseQuery } from "@/app/api/_lib/respond";
import { getNetwork, toStationSummary } from "@/lib/metro/network";
import { searchStations } from "@/lib/metro/search";

const Query = z.object({
  q: z.string().max(80).default(""),
  line: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(500).default(50),
});

/** `GET /api/stations?q=&line=&limit=` */
export async function GET(request: NextRequest) {
  const query = parseQuery(request.nextUrl.searchParams, Query);
  if ("response" in query) return query.response;
  const { q, line, limit } = query.data;

  const summaries = getNetwork().stations.map(toStationSummary);
  const pool = line ? summaries.filter((s) => s.lineIds.includes(line)) : summaries;
  return Response.json({ stations: searchStations(pool, q, limit) });
}
