import { getNetwork, toLineSummary } from "@/lib/metro/network";

/** `GET /api/lines` */
export async function GET() {
  const map = getNetwork();
  return Response.json({ lines: map.lines.map((l) => toLineSummary(map, l.id)!) });
}
