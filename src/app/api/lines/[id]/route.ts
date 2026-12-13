import { apiError } from "@/app/api/_lib/respond";
import { getNetwork, toLineSummary, toStationSummary } from "@/lib/metro/network";

/** `GET /api/lines/{id}`: the line and its stations in running order. */
export async function GET(_request: Request, ctx: RouteContext<"/api/lines/[id]">) {
  const { id } = await ctx.params;
  const map = getNetwork();
  const line = map.lines.find((l) => l.id === id);
  if (!line) return apiError(404, "not-found", `No line "${id}"`);

  const stationsById = new Map(map.stations.map((s) => [s.id, s]));
  return Response.json({
    line: toLineSummary(map, id),
    stations: line.stationIds.map((sid) => toStationSummary(stationsById.get(sid)!)),
  });
}
