import type { NextRequest } from "next/server";
import { z } from "zod";

import { apiError, parseQuery } from "@/app/api/_lib/respond";
import { RouteError } from "@/lib/metro/routing";
import { planJourney } from "@/lib/metro/service";
import { ROUTE_MODES } from "@/lib/metro/types";

const Query = z.object({
  from: z.string().min(1),
  to: z.string().min(1),
  mode: z.enum(ROUTE_MODES).default("fastest"),
  // `live=false` skips DMRC and returns the offline estimate.
  live: z.enum(["true", "false"]).default("true").transform((v) => v === "true"),
});

/** `GET /api/journey?from=&to=&mode=` */
export async function GET(request: NextRequest) {
  const query = parseQuery(request.nextUrl.searchParams, Query);
  if ("response" in query) return query.response;
  const { from, to, mode, live } = query.data;

  try {
    return Response.json({ journey: await planJourney(from, to, mode, { live }) });
  } catch (err) {
    if (err instanceof RouteError) {
      return apiError(err.code === "unknown-station" ? 404 : 422, err.code, err.message);
    }
    throw err;
  }
}
