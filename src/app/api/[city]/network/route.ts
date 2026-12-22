import { cityFrom } from "@/app/api/_lib/respond";
import { cityParams } from "@/lib/metro/cities";
import type { NetworkResponse } from "@/lib/metro/types";

export const generateStaticParams = cityParams;

/** `GET /api/{city}/network`: static, so Next prerenders it at build time. */
export async function GET(_request: Request, { params }: RouteContext<"/api/[city]/network">) {
  const found = await cityFrom(params);
  if ("response" in found) return found.response;
  const { id, name, metro, center, operators, map, diagram, phoneView = null } = found.city;
  const { lines, stations, walks, bounds } = map;
  return Response.json({
    city: { id, name, metro, center },
    operators: operators.map((o) => ({ id: o.id, name: o.name })),
    lines, stations, walks, bounds, diagram, phoneView,
  } satisfies NetworkResponse);
}
