import { cityFrom } from "@/app/api/_lib/respond";
import { cityParams } from "@/lib/metro/cities";
import { placesNear } from "@/lib/metro/places";
import type { PlacesResponse } from "@/lib/metro/types";

export const generateStaticParams = cityParams;

/** `GET /api/{city}/places`: static, so Next prerenders it at build time. */
export async function GET(_request: Request, { params }: RouteContext<"/api/[city]/places">) {
  const found = await cityFrom(params);
  if ("response" in found) return found.response;
  const { places, map } = found.city;
  return Response.json({ places: placesNear(places, map.stations) } satisfies PlacesResponse);
}
