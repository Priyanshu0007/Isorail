"use client";

import { Footprints, X } from "lucide-react";

import { cx } from "@/lib/cx";
import { formatDuration, linesOf } from "@/lib/format";
import type { Line, Station, WalkLink } from "@/lib/metro/types";

import { LineBadge } from "@/components/LineBadge";

interface StationCardProps {
  station: Station;
  linesById: Map<string, Line>;
  stationsById: Map<string, Station>;
  /** Stations a short walk away. */
  walks: WalkLink[];
  onOpenStation: (stationId: string) => void;
  onFrom: () => void;
  onTo: () => void;
  /** Omitted while a trip is planned, when the map shows the route instead of lines. */
  onShowLine?: (lineId: string) => void;
  onClose: () => void;
}

/** What tapping a station on the map opens: its lines and directions from or to it. */
export function StationCard(props: StationCardProps) {
  const { station, linesById, stationsById, walks, onOpenStation, onFrom, onTo, onShowLine, onClose } = props;
  const lines = linesOf(station, linesById);
  return (
    <div className="px-5 pt-4 pb-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[19px] leading-6 font-semibold tracking-[-0.01em] text-ink">{station.name}</h2>
          <p className="mt-0.5 text-[13px] text-ink-2">
            {station.code && <span className="font-mono">{station.code}</span>}
            {station.code && " · "}
            {lines.length > 1 ? `Interchange, ${lines.length} lines` : "Metro station"}
            {station.area && ` in ${station.area}`}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close station"
          className="-mr-2 grid size-9 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-surface-2 hover:text-ink"
        >
          <X className="size-5" strokeWidth={2} />
        </button>
      </div>

      <ul className={cx("mt-3 flex flex-wrap gap-y-1", onShowLine ? "-ml-2 gap-x-1" : "gap-x-4")}>
        {lines.map((line) => {
          const content = (
            <>
              <LineBadge line={line} />
              <span aria-hidden="true">{line.name.replace(/ \(.*\)$/, "")}</span>
            </>
          );
          return (
            <li key={line.id}>
              {onShowLine ? (
                <button
                  type="button"
                  onClick={() => onShowLine(line.id)}
                  className="flex h-9 items-center gap-2 rounded-lg px-2 text-[13px] text-ink transition-colors hover:bg-surface-2"
                >
                  {content}
                </button>
              ) : (
                <span className="flex h-9 items-center gap-2 text-[13px] text-ink">{content}</span>
              )}
            </li>
          );
        })}
      </ul>

      {walks.map((walk) => {
        const other = stationsById.get(walk.toStationId);
        if (!other) return null;
        return (
          <button
            key={other.id}
            type="button"
            onClick={() => onOpenStation(other.id)}
            className="-ml-2 mt-1 flex min-h-9 items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] text-ink transition-colors hover:bg-surface-2"
          >
            <Footprints aria-hidden="true" className="size-4 shrink-0 text-ink-2" strokeWidth={1.75} />
            <span>
              {formatDuration(walk.durationS)} walk to {other.name}
            </span>
            {linesOf(other, linesById).map((line) => (
              <LineBadge key={line.id} line={line} />
            ))}
          </button>
        );
      })}

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onFrom}
          className="h-10 rounded-full border border-hairline text-[14px] font-medium text-ink hover:bg-surface-2"
        >
          Start here
        </button>
        <button
          type="button"
          onClick={onTo}
          className="h-10 rounded-full bg-accent text-[14px] font-medium text-accent-ink hover:opacity-90"
        >
          Go here
        </button>
      </div>
    </div>
  );
}
