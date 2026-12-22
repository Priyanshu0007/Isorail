import { getNetwork } from "@/lib/metro/network";
import type { NetworkResponse } from "@/lib/metro/types";

/** `GET /api/network`: static, so Next prerenders it at build time. */
export async function GET() {
  const { network, lines, stations, walks, bounds } = getNetwork();
  return Response.json({ network, lines, stations, walks, bounds } satisfies NetworkResponse);
}
