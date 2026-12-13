import { connection } from "next/server";

import { getNetworkStatus } from "@/lib/metro/service";

/** `GET /api/status`: live line status, fetched per request (cached in memory for a minute). */
export async function GET() {
  await connection();
  return Response.json(await getNetworkStatus());
}
