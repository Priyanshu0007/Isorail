"use client";

import { X } from "lucide-react";

import { linesOf } from "@/app/_lib/format";
import type { Line, Station } from "@/lib/metro/types";

import { LineBadge } from "./LineBadge";

interface StationCardProps {
  station: Station;
  linesById: Map<string, Line>;
  onFrom: () => void;
  onTo: () => void;
  onClose: () => void;
}

/** What tapping a station on the map opens: its lines and directions from or to it. */
export function StationCard({ station, linesById, onFrom, onTo, onClose }: StationCardProps) {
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

      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
        {lines.map((line) => (
          <li key={line.id} className="flex items-center gap-2 text-[13px] text-ink">
            <LineBadge line={line} />
            {line.name.replace(/ \(.*\)$/, "")}
          </li>
        ))}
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
