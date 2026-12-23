"use client";

import { cx } from "@/lib/cx";
import { plural } from "@/lib/format";
import type { Line, LineStatus, NetworkResponse, NetworkStatus } from "@/lib/metro/types";

import { LineBadge } from "@/components/LineBadge";

interface LinesOverviewProps {
  network: NetworkResponse;
  status: NetworkStatus | null;
  onOpenLine: (lineId: string) => void;
  onHoverLine: (lineId: string | null) => void;
}

export function OverviewHeader({ network, status }: Pick<LinesOverviewProps, "network" | "status">) {
  const disrupted = status?.lines.filter((l) => !l.isNormal) ?? [];
  return (
    <div className="px-5 pt-4 pb-3">
      <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-ink">Where to?</h2>
      <p className="mt-0.5 text-[13px] text-ink-2">
        Search two stations above, or tap a station or line on the map. {plural(network.lines.length, "line")},{" "}
        {plural(network.stations.length, "station")}.
      </p>
      {status?.available && (
        <p className={cx("mt-2 flex items-center gap-1.5 text-[13px]", disrupted.length ? "text-danger" : "text-ok")}>
          <span aria-hidden="true" className="size-2 rounded-full bg-current" />
          {disrupted.length
            ? `Disruption on ${plural(disrupted.length, "line")}`
            : `Normal service on all ${status.operator} lines`}
        </p>
      )}
    </div>
  );
}

/** The idle state on desktop: every line, its terminals and live status; hovering one lights it up on the map, tapping opens it. */
export function LinesOverview({ network, status, onOpenLine, onHoverLine }: LinesOverviewProps) {
  const nameOf = new Map(network.stations.map((s) => [s.id, s.name]));
  const statusOf = new Map<string, LineStatus>(status?.lines.map((l) => [l.lineId, l]) ?? []);

  return (
    <ul className="px-2 pb-3" aria-label="Metro lines" onMouseLeave={() => onHoverLine(null)}>
      {network.lines.map((line: Line) => {
        const lineStatus = statusOf.get(line.id);
        return (
          <li key={line.id}>
            <button
              type="button"
              onClick={() => onOpenLine(line.id)}
              onMouseEnter={() => onHoverLine(line.id)}
              onFocus={() => onHoverLine(line.id)}
              onBlur={() => onHoverLine(null)}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-surface-2"
            >
              <LineBadge line={line} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-medium text-ink">{line.name}</span>
                <span className="block truncate text-[12px] text-ink-2">
                  {nameOf.get(line.stationIds[0]!)} – {nameOf.get(line.stationIds.at(-1)!)}
                </span>
              </span>
              {lineStatus && !lineStatus.isNormal && (
                <span className="shrink-0 text-[12px] font-medium text-danger">{lineStatus.status}</span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
