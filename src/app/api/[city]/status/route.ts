import { connection } from "next/server";

import { cityFrom } from "@/app/api/_lib/respond";
import { getNetworkStatus } from "@/lib/metro/service";

/** `GET /api/{city}/status`: live line status, fetched per request (cached in memory for a minute). */
export async function GET(_request: Request, { params }: RouteContext<"/api/[city]/status">) {
  await connection();
  const found = await cityFrom(params);
  if ("response" in found) return found.response;
  return Response.json(await getNetworkStatus(found.city));
}
