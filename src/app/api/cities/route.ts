import { citySummaries } from "@/lib/metro/cities";
import type { CitiesResponse } from "@/lib/metro/types";

/** `GET /api/cities`: static, so Next prerenders it at build time. */
export async function GET() {
  return Response.json({ cities: citySummaries() } satisfies CitiesResponse);
}
