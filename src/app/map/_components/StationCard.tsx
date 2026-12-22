"use client";

import { X } from "lucide-react";

import { cx } from "@/lib/cx";
import { linesOf } from "@/lib/format";
import type { Line, Station } from "@/lib/metro/types";

import { LineBadge } from "@/components/LineBadge";

interface StationCardProps {
  station: Station;
  linesById: Map<string, Line>;
  onFrom: () => void;
  onTo: () => void;
  /** Omitted while a trip is planned, when the map shows the route instead of lines. */
  onShowLine?: (lineId: string) => void;
  onClose: () => void;
}

/** What tapping a station on the map opens: its lines and directions from or to it. */
export function StationCard({ station, linesById, onFrom, onTo, onShowLine, onClose }: StationCardProps) {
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
