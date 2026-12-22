import type { NextRequest } from "next/server";
import { z } from "zod";

import { apiError, cityFrom, parseQuery } from "@/app/api/_lib/respond";
import { RouteError } from "@/lib/metro/routing";
import { planJourney } from "@/lib/metro/service";
import { ROUTE_MODES } from "@/lib/metro/types";

const Query = z.object({
  from: z.string().min(1),
  to: z.string().min(1),
  mode: z.enum(ROUTE_MODES).default("fastest"),
  // `live=false` skips the city's live planner and returns the offline estimate.
  live: z.enum(["true", "false"]).default("true").transform((v) => v === "true"),
});

/** `GET /api/{city}/journey?from=&to=&mode=` */
export async function GET(request: NextRequest, { params }: RouteContext<"/api/[city]/journey">) {
  const found = await cityFrom(params);
  if ("response" in found) return found.response;
  const query = parseQuery(request.nextUrl.searchParams, Query);
  if ("response" in query) return query.response;
  const { from, to, mode, live } = query.data;

  try {
    return Response.json({ journey: await planJourney(found.city, from, to, mode, { live }) });
  } catch (err) {
    if (err instanceof RouteError) {
      return apiError(err.code === "unknown-station" ? 404 : 422, err.code, err.message);
    }
    throw err;
  }
}
