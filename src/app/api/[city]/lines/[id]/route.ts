import { apiError, cityFrom } from "@/app/api/_lib/respond";
import { toLineSummary, toStationSummary } from "@/lib/metro/network";

/** `GET /api/{city}/lines/{id}`: the line and its stations in running order. */
export async function GET(_request: Request, { params }: RouteContext<"/api/[city]/lines/[id]">) {
  const found = await cityFrom(params);
  if ("response" in found) return found.response;
  const { id } = await params;
  const { map } = found.city;
  const line = map.lines.find((l) => l.id === id);
  if (!line) return apiError(404, "not-found", `No line "${id}"`);

  const stationsById = new Map(map.stations.map((s) => [s.id, s]));
  return Response.json({
    line: toLineSummary(map, id),
    stations: line.stationIds.map((sid) => toStationSummary(stationsById.get(sid)!)),
  });
}
