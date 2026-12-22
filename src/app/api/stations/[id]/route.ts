import { apiError } from "@/app/api/_lib/respond";
import { getNetwork, toStationSummary } from "@/lib/metro/network";
import { runningOrder } from "@/lib/metro/running-order";
import type { StationDetail } from "@/lib/metro/types";

/** `GET /api/stations/{id}`: the station, its lines and the stations either side on each. */
export async function GET(_request: Request, ctx: RouteContext<"/api/stations/[id]">) {
  const { id } = await ctx.params;
  const map = getNetwork();
  const station = map.stations.find((s) => s.id === id);
  if (!station) return apiError(404, "not-found", `No station "${id}"`);

  const stationsById = new Map(map.stations.map((s) => [s.id, s]));
  const summaryOf = (sid: string | undefined) => {
    const s = sid ? stationsById.get(sid) : undefined;
    return s ? toStationSummary(s) : null;
  };

  const summary = toStationSummary(station);
  const detail: StationDetail = {
    ...summary,
    platforms: station.platforms,
    neighbours: summary.lineIds.map((lineId) => {
      const ids = runningOrder(map.lines.find((l) => l.id === lineId)!);
      const i = ids.indexOf(id);
      return { lineId, previous: summaryOf(ids[i - 1]), next: summaryOf(ids[i + 1]) };
    }),
  };
  return Response.json({ station: detail });
}
