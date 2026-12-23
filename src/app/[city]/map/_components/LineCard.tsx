"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";

import { cx } from "@/lib/cx";
import { formatDuration, linesOf, plural } from "@/lib/format";
import { walksFrom } from "@/lib/metro/journey-parts";
import type { Line, LineStatus, Operator, Station, WalkLink } from "@/lib/metro/types";

import { LineBadge } from "@/components/LineBadge";

interface LineHeaderProps {
  line: Line;
  /** The city's, main one first. */
  operators: Operator[];
  status: LineStatus | undefined;
  stationsById: Map<string, Station>;
  onClose: () => void;
}

/** What picking a line opens: its name, ends and live status. */
export function LineHeader({ line, operators, status, stationsById, onClose }: LineHeaderProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus({ preventScroll: true }), [line.id]);

  const operator = operators.find((o) => o.id === line.operator)!;
  const nameOf = (id: string | undefined) => (id && stationsById.get(id)?.name) ?? "";
  return (
    <div className="px-5 pt-4 pb-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="flex items-center gap-2 text-[19px] leading-6 font-semibold tracking-[-0.01em] text-ink"
          >
            <LineBadge line={line} />
            <span aria-hidden="true">{line.name}</span>
          </h2>
          <p className="mt-1 text-[13px] text-ink-2">
            {nameOf(line.stationIds[0])} – {nameOf(line.stationIds.at(-1))}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close line"
          className="-mr-2 grid size-9 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-surface-2 hover:text-ink"
        >
          <X className="size-5" strokeWidth={2} />
        </button>
      </div>
      <p className="mt-2 flex items-center gap-4 text-[13px] text-ink-2 tabular-nums">
        {plural(line.stationIds.length, "station")}
        {status && (
          <span className={cx("flex items-center gap-1.5", status.isNormal ? "text-ok" : "text-danger")}>
            <span aria-hidden="true" className="size-2 rounded-full bg-current" />
            {status.isNormal ? "Normal service" : status.status}
          </span>
        )}
      </p>
      {operator !== operators[0] && (
        <p className="mt-2 text-[13px] text-ink-2">
          Run by {operator.name} ({operator.id}). It needs its own ticket.
        </p>
      )}
      {line.loopsBackTo && (
        <p className="mt-2 text-[13px] text-ink-2">
          From {nameOf(line.loopsBackTo)}, trains run one way round a loop and come back to it.
        </p>
      )}
    </div>
  );
}

interface LineStationsProps {
  line: Line;
  linesById: Map<string, Line>;
  stationsById: Map<string, Station>;
  walks: WalkLink[];
  onPick: (stationId: string) => void;
  onHover: (stationId: string | null) => void;
}

/** Every station in running order, on a rail in the line's colour. */
export function LineStations({ line, linesById, stationsById, walks, onPick, onHover }: LineStationsProps) {
  const last = line.stationIds.length - 1;
  return (
    <ol className="px-2 pb-3" aria-label={`${line.name} stations`} onMouseLeave={() => onHover(null)}>
      {line.stationIds.map((id, i) => {
        const station = stationsById.get(id);
        if (!station) return null;
        const here = linesOf(station, linesById).filter((l) => l.code !== line.code);
        const onFoot = walksFrom(walks, id).map((w) => ({ ...w, to: stationsById.get(w.toStationId)! }));
        const changes = [...here, ...onFoot.flatMap((w) => linesOf(w.to, linesById))];
        return (
          <li key={id}>
            <button
              type="button"
              onClick={() => onPick(id)}
              onMouseEnter={() => onHover(id)}
              onFocus={() => onHover(id)}
              onBlur={() => onHover(null)}
              className="relative flex min-h-10 w-full items-center gap-3 rounded-xl py-2 pr-3 pl-12 text-left transition-colors hover:bg-surface-2"
            >
              <span
                aria-hidden="true"
                className={cx(
                  "absolute left-[1.375rem] w-1.5",
                  i === 0 ? "top-1/2" : "top-0",
                  i === last ? "bottom-1/2" : "bottom-0",
                )}
                style={{ backgroundColor: line.color }}
              />
              <span
                aria-hidden="true"
                className={cx(
                  "absolute top-1/2 left-[1.5625rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-surface",
                  changes.length > 0 ? "size-4 border-[3px] border-ink" : "size-2.5 border-2",
                )}
                style={changes.length > 0 ? undefined : { borderColor: line.color }}
              />
              <span
                className={cx(
                  "min-w-0 flex-1 text-[14px] leading-5 text-ink",
                  (changes.length > 0 || i === 0 || i === last) && "font-medium",
                )}
              >
                {station.name}
                {onFoot.map((w) => (
                  <span key={w.toStationId} className="block text-[12px] leading-4 font-normal text-ink-2">
                    {formatDuration(w.durationS)} walk to {w.to.name}
                  </span>
                ))}
              </span>
              {changes.length > 0 && (
                <span className="flex shrink-0 gap-1">
                  {changes.map((l) => (
                    <LineBadge key={l.id} line={l} />
                  ))}
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ol>
  );
}
