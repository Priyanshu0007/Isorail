import { cityFrom } from "@/app/api/_lib/respond";
import { cityParams } from "@/lib/metro/cities";
import { toLineSummary } from "@/lib/metro/network";

export const generateStaticParams = cityParams;

/** `GET /api/{city}/lines` */
export async function GET(_request: Request, { params }: RouteContext<"/api/[city]/lines">) {
  const found = await cityFrom(params);
  if ("response" in found) return found.response;
  const { map } = found.city;
  return Response.json({ lines: map.lines.map((l) => toLineSummary(map, l.id)!) });
}
