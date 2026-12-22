"use client";

import { ChevronDown, CircleCheck, Info, RotateCw } from "lucide-react";
import { Fragment, useState } from "react";

import { cx } from "@/lib/cx";
import { formatDistance, formatDuration, plural } from "@/lib/format";
import type { Journey, JourneyLeg, Line, Station } from "@/lib/metro/types";

import { LineBadge } from "@/components/LineBadge";

interface JourneyDetailsProps {
  journey: Journey;
  linesById: Map<string, Line>;
  stationsById: Map<string, Station>;
}

/** The answer, first: time, fare, stops and changes, plus where the numbers came from. */
export function JourneySummary({ journey }: { journey: Journey }) {
  const official = journey.source === "dmrc";
  return (
    <div className="px-5 pt-4 pb-3">
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-[26px] leading-none font-semibold tracking-[-0.02em] text-ink tabular-nums">
          {formatDuration(journey.durationS)}
        </p>
        <p className="text-[22px] leading-none font-semibold text-ink tabular-nums">
          {journey.fare ? `₹${journey.fare.amount}` : <span className="text-base font-medium text-ink-2">Fare n/a</span>}
        </p>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[13px] text-ink-2">
        <p className="tabular-nums">
          {plural(journey.stationCount, "stop")} ·{" "}
          {journey.interchanges === 0 ? "No changes" : plural(journey.interchanges, "change")}
          {journey.distanceM !== null && ` · ${formatDistance(journey.distanceM)}`}
        </p>
        <p className={cx("flex items-center gap-1", official ? "text-ok" : "text-ink-2")}>
          {official ? (
            <CircleCheck className="size-3.5" strokeWidth={2.25} />
          ) : (
            <Info className="size-3.5" strokeWidth={2.25} />
          )}
          {official ? "DMRC fare and time" : "Estimated time and fare"}
        </p>
      </div>
      {!official && (
        <p className="mt-2 text-[12px] leading-snug text-ink-3">
          DMRC’s planner didn’t answer, so this is planned from the network map
          {journey.fare === null ? "; Airport Express fares can’t be estimated." : "."}
        </p>
      )}
    </div>
  );
}

type Row =
  | { kind: "node"; stationId: string; role: "start" | "change" | "end"; in?: string; out?: string; nextLine?: Line }
  | { kind: "ride"; leg: JourneyLeg; line: Line; index: number }
  | { kind: "stop"; stationId: string; color: string };

/** Step-by-step directions on a rail drawn in each line's colour. */
export function JourneySteps({ journey, linesById, stationsById }: JourneyDetailsProps) {
  const [openLegs, setOpenLegs] = useState<Set<number>>(new Set());
  const legsTime = journey.legs.reduce((s, l) => s + l.durationS, 0);
  const changeS = journey.interchanges > 0 ? Math.max(60, (journey.durationS - legsTime) / journey.interchanges) : 0;

  const rows: Row[] = [];
  journey.legs.forEach((leg, i) => {
    const line = linesById.get(leg.lineId)!;
    const prev = journey.legs[i - 1];
    rows.push({
      kind: "node",
      stationId: leg.stationIds[0]!,
      role: i === 0 ? "start" : "change",
      in: prev ? linesById.get(prev.lineId)?.color : undefined,
      out: line.color,
      nextLine: i === 0 ? undefined : line,
    });
    rows.push({ kind: "ride", leg, line, index: i });
    if (openLegs.has(i)) {
      for (const id of leg.stationIds.slice(1, -1)) rows.push({ kind: "stop", stationId: id, color: line.color });
    }
  });
  const last = journey.legs.at(-1);
  if (last) {
    rows.push({
      kind: "node",
      stationId: last.stationIds.at(-1)!,
      role: "end",
      in: linesById.get(last.lineId)?.color,
    });
  }

  const toggle = (i: number) =>
    setOpenLegs((s) => {
      const next = new Set(s);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  const nameOf = (id: string) => stationsById.get(id)?.name ?? id;

  return (
    <ol className="px-4 pb-4" aria-label="Directions">
      {rows.map((row, i) => (
        <Fragment key={i}>
          {row.kind === "node" && (
            <li className="grid grid-cols-[2rem_1fr] gap-x-3">
              <Rail top={row.in} bottom={row.out} node={row.role === "change" ? "change" : "end"} />
              <div className="py-2.5">
                <p className="text-[15px] leading-5 font-semibold text-ink">{nameOf(row.stationId)}</p>
                {row.role === "change" && row.nextLine && (
                  <p className="mt-0.5 text-[13px] text-ink-2">
                    Change to {row.nextLine.name} · about {formatDuration(changeS)}
                  </p>
                )}
                {row.role === "end" && <p className="mt-0.5 text-[13px] text-ink-2">Destination</p>}
              </div>
            </li>
          )}
          {row.kind === "ride" && (
            <li className="grid grid-cols-[2rem_1fr] gap-x-3">
              <Rail top={row.line.color} bottom={row.line.color} />
              <div className="py-2">
                <div className="flex items-center gap-2">
                  <LineBadge line={row.line} />
                  <span className="text-[14px] font-medium text-ink">{row.line.name}</span>
                </div>
                {row.leg.towards && (
                  <p className="mt-1 text-[13px] text-ink-2">Towards {row.leg.towards}</p>
                )}
                {row.leg.platform && <p className="text-[13px] text-ink-2">{row.leg.platform}</p>}
                {row.leg.stationIds.length > 2 ? (
                  <button
                    type="button"
                    onClick={() => toggle(row.index)}
                    aria-expanded={openLegs.has(row.index)}
                    className="-ml-2 mt-1 flex h-8 items-center gap-1 rounded-lg px-2 text-[13px] font-medium text-ink-2 tabular-nums hover:bg-surface-2 hover:text-ink"
                  >
                    {plural(row.leg.stationIds.length - 1, "stop")} · {formatDuration(row.leg.durationS)}
                    <ChevronDown
                      className={cx("size-4 transition-transform", openLegs.has(row.index) && "rotate-180")}
                    />
                  </button>
                ) : (
                  <p className="mt-1 text-[13px] text-ink-2 tabular-nums">
                    1 stop · {formatDuration(row.leg.durationS)}
                  </p>
                )}
              </div>
            </li>
          )}
          {row.kind === "stop" && (
            <li className="grid grid-cols-[2rem_1fr] gap-x-3">
              <Rail top={row.color} bottom={row.color} node="stop" />
              <p className="py-1.5 text-[13px] text-ink-2">{nameOf(row.stationId)}</p>
            </li>
          )}
        </Fragment>
      ))}
    </ol>
  );
}

/** One cell of the route rail: the incoming and outgoing line colour, with an optional stop. */
function Rail({ top, bottom, node }: { top?: string; bottom?: string; node?: "end" | "change" | "stop" }) {
  const nodeY = node === "stop" ? "top-1/2" : "top-[1.25rem]";
  return (
    <div aria-hidden="true" className="relative">
      {top && (
        <span
          className={cx("absolute left-1/2 w-1.5 -translate-x-1/2", node ? `top-0 ${node === "stop" ? "h-1/2" : "h-[1.25rem]"}` : "inset-y-0")}
          style={{ backgroundColor: top }}
        />
      )}
      {bottom && node && (
        <span
          className={cx("absolute bottom-0 left-1/2 w-1.5 -translate-x-1/2", nodeY)}
          style={{ backgroundColor: bottom }}
        />
      )}
      {node && (
        <span
          className={cx(
            "absolute left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-surface",
            nodeY,
            node === "stop" ? "size-2 border-2 border-surface" : "size-4 border-[3.5px] border-ink",
          )}
          style={node === "stop" ? { backgroundColor: "var(--surface)", boxShadow: `0 0 0 2px ${top}` } : undefined}
        />
      )}
    </div>
  );
}

export function JourneySkeleton() {
  return (
    <div className="animate-pulse px-5 py-4" aria-label="Planning route" role="status">
      <div className="flex justify-between">
        <div className="h-6 w-28 rounded-md bg-surface-3" />
        <div className="h-6 w-12 rounded-md bg-surface-3" />
      </div>
      <div className="mt-3 h-3.5 w-48 rounded bg-surface-3" />
      <div className="mt-6 space-y-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex gap-3">
            <div className="size-4 rounded-full bg-surface-3" />
            <div className="h-4 flex-1 rounded bg-surface-3" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function JourneyError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="px-5 py-4" role="alert">
      <p className="text-[15px] font-semibold text-ink">Couldn’t plan this route</p>
      <p className="mt-1 text-[13px] text-ink-2">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-full bg-surface-2 px-4 text-[13px] font-medium text-ink hover:bg-surface-3"
      >
        <RotateCw className="size-3.5" strokeWidth={2.25} />
        Try again
      </button>
    </div>
  );
}
