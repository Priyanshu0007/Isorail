import { getNetwork } from "@/lib/metro/network";
import { placesNear } from "@/lib/metro/places";
import type { PlacesResponse } from "@/lib/metro/types";

/** `GET /api/places`: static, so Next prerenders it at build time. */
export async function GET() {
  return Response.json({ places: placesNear(getNetwork().stations) } satisfies PlacesResponse);
}
