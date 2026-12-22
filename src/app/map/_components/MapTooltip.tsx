"use client";

import { linesOf, plural } from "@/lib/format";
import type { Line, NetworkResponse } from "@/lib/metro/types";

import { LineBadge } from "@/components/LineBadge";

export interface MapTarget {
  kind: "station" | "line";
  id: string;
}

/** Names whatever the pointer is over. Rendered inside a MapLibre popup, which places it. */
export function MapTooltip({ target, network }: { target: MapTarget; network: NetworkResponse }) {
  const linesById = new Map<string, Line>(network.lines.map((l) => [l.id, l]));

  if (target.kind === "line") {
    const line = linesById.get(target.id);
    if (!line) return null;
    return (
      <div className="flex items-center gap-2 px-2.5 py-2">
        <LineBadge line={line} />
        <span className="text-[13px] font-medium whitespace-nowrap text-ink">{line.name}</span>
        <span className="text-[12px] whitespace-nowrap text-ink-2 tabular-nums">
          {plural(line.stationIds.length, "station")}
        </span>
      </div>
    );
  }

  const station = network.stations.find((s) => s.id === target.id);
  if (!station) return null;
  return (
    <div className="flex max-w-64 flex-col gap-1.5 px-2.5 py-2">
      <span className="text-[13px] leading-4 font-semibold text-balance text-ink">{station.name}</span>
      <span className="flex gap-1">
        {linesOf(station, linesById).map((line) => (
          <LineBadge key={line.id} line={line} />
        ))}
      </span>
    </div>
  );
}
