"use client";

import { ChevronDown, CircleCheck, Footprints, Info, RotateCw } from "lucide-react";
import { Fragment, useState } from "react";

import { cx } from "@/lib/cx";
import { formatDistance, formatDuration, listTickets, plural, sellers } from "@/lib/format";
import { changeSeconds, journeyParts, type JourneyPart } from "@/lib/metro/journey-parts";
import type { Estimate, Journey, JourneyLeg, JourneyWalk, Line, Station } from "@/lib/metro/types";

import { LineBadge } from "@/components/LineBadge";

interface JourneyDetailsProps {
  journey: Journey;
  linesById: Map<string, Line>;
  stationsById: Map<string, Station>;
}

/** Why the answer is an estimate, for the operator whose part it is. */
function whyEstimated({ operator, of, reason }: Estimate, part: string) {
  if (reason === "no-answer") return `${operator}’s planner didn’t answer, so ${part} is planned from the network map.`;
  return of === "time"
    ? `The fare is ${operator}’s own. We haven’t confirmed its train times, so the time is worked out from the network map.`
    : `We haven’t confirmed ${operator}’s own times and fares, so ${part} is worked out from the network map.`;
}

/** The answer, first: time, fare, stops and changes, plus where the numbers came from. */
export function JourneySummary({ journey, linesById }: Pick<JourneyDetailsProps, "journey" | "linesById">) {
  if (journey.legs.length === 0) return <WalkSummary walk={journey.walks[0]!} />;
  const official = journey.source === "official";
  const tickets = journey.fare?.tickets ?? [];
  const notes = journey.estimates.map((e) => whyEstimated(e, tickets.length > 1 ? "its part" : "this"));
  if (journey.unpricedLineId) notes.push(`${linesById.get(journey.unpricedLineId)?.name} fares can’t be estimated.`);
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
          {official
            ? `${sellers(tickets)} ${tickets.length > 1 ? "fares" : "fare"} and time`
            : journey.fare && !journey.fare.estimated
              ? `${sellers(tickets)} ${tickets.length > 1 ? "fares" : "fare"}, estimated time`
              : "Estimated time and fare"}
        </p>
      </div>
      {tickets.length > 1 && (
        <p className="mt-2 text-[13px] text-ink tabular-nums">
          {listTickets(tickets)}
        </p>
      )}
      {notes.length > 0 && <p className="mt-2 text-[12px] leading-snug text-ink-3">{notes.join(" ")}</p>}
    </div>
  );
}

/** Two stations so close that there is no train to take. */
function WalkSummary({ walk }: { walk: JourneyWalk }) {
  return (
    <div className="px-5 pt-4 pb-3">
      <p className="text-[26px] leading-none font-semibold tracking-[-0.02em] text-ink tabular-nums">
        {formatDuration(walk.durationS)}
      </p>
      <p className="mt-2 text-[13px] text-ink-2 tabular-nums">
        {formatDistance(walk.distanceM)} on foot by the {walk.via}. No train or ticket needed.
      </p>
    </div>
  );
}

type Row =
  | { kind: "node"; stationId: string; note?: string; in?: string; out?: string }
  | { kind: "walk"; walk: JourneyWalk }
  | { kind: "ride"; leg: JourneyLeg; line: Line; index: number }
  | { kind: "stop"; stationId: string; color: string };

/** Step-by-step directions on a rail drawn in each line's colour. */
export function JourneySteps({ journey, linesById, stationsById }: JourneyDetailsProps) {
  const [openLegs, setOpenLegs] = useState<Set<number>>(new Set());
  const changeS = changeSeconds(journey);
  const parts = journeyParts(journey);
  const lineOf = (leg: JourneyLeg) => linesById.get(leg.lineId)!;
  const colorOf = (part: JourneyPart | undefined) => (part?.kind === "ride" ? lineOf(part).color : undefined);

  const rows: Row[] = [];
  parts.forEach((part, i) => {
    const prev = parts[i - 1];
    let note: string | undefined;
    if (prev && part.kind === "ride") {
      const { name } = lineOf(part);
      note = part.staysOn
        ? `Stay on the train, now on ${name}`
        : prev.kind === "ride"
          ? `Change to ${name} · about ${formatDuration(changeS)}`
          : `Board ${name}${prev.waitS > 0 ? ` · about ${formatDuration(prev.waitS)} wait` : ""}`;
    }
    rows.push({ kind: "node", stationId: part.stationIds[0]!, note, in: colorOf(prev), out: colorOf(part) });
    if (part.kind === "walk") {
      rows.push({ kind: "walk", walk: part });
      return;
    }
    const line = lineOf(part);
    rows.push({ kind: "ride", leg: part, line, index: i });
    if (openLegs.has(i)) {
      for (const id of part.stationIds.slice(1, -1)) rows.push({ kind: "stop", stationId: id, color: line.color });
    }
  });
  const last = parts.at(-1);
  if (last) {
    rows.push({ kind: "node", stationId: last.stationIds.at(-1)!, note: "Destination", in: colorOf(last) });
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
              <Rail top={row.in} bottom={row.out} node="station" />
              <div className="py-2.5">
                <p className="text-[15px] leading-5 font-semibold text-ink">{nameOf(row.stationId)}</p>
                {row.note && <p className="mt-0.5 text-[13px] text-ink-2">{row.note}</p>}
              </div>
            </li>
          )}
          {row.kind === "walk" && (
            <li className="grid grid-cols-[2rem_1fr] gap-x-3">
              <WalkRail />
              <div className="py-2">
                <p className="flex items-center gap-2 text-[14px] font-medium text-ink">
                  <Footprints aria-hidden="true" className="size-4 shrink-0 text-ink-2" strokeWidth={2} />
                  Walk to {nameOf(row.walk.toStationId)}
                </p>
                <p className="mt-1 text-[13px] text-ink-2 tabular-nums">
                  {formatDistance(row.walk.distanceM)} by the {row.walk.via} · about {formatDuration(row.walk.durationS)}
                </p>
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

function RailTrack({ color, className }: { color: string; className: string }) {
  return <span className={cx("absolute left-1/2 w-1.5 -translate-x-1/2", className)} style={{ backgroundColor: color }} />;
}

/** A walk's stretch of the rail. It reaches into the cells around it, so its dots run evenly from ring to ring. */
export function WalkRail() {
  return (
    <div aria-hidden="true" className="relative">
      <span className="absolute -inset-y-2.5 left-1/2 -translate-x-1/2 border-l-4 border-dotted border-ink-3" />
    </div>
  );
}

/** One cell of the route rail: the incoming and outgoing line colour, with an optional stop. */
function Rail({ top, bottom, node }: { top?: string; bottom?: string; node?: "station" | "stop" }) {
  const nodeY = node === "stop" ? "top-1/2" : "top-[1.25rem]";
  return (
    <div aria-hidden="true" className="relative">
      {top && (
        <RailTrack color={top} className={node ? `top-0 ${node === "stop" ? "h-1/2" : "h-[1.25rem]"}` : "inset-y-0"} />
      )}
      {bottom && node && <RailTrack color={bottom} className={cx("bottom-0", nodeY)} />}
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

interface JourneyErrorProps {
  title?: string;
  message: string;
  /** Left out when asking again would give the same answer. */
  onRetry?: () => void;
}

export function JourneyError({ title = "Couldn’t plan this route", message, onRetry }: JourneyErrorProps) {
  return (
    <div className="px-5 py-4" role="alert">
      <p className="text-[15px] font-semibold text-ink">{title}</p>
      <p className="mt-1 text-[13px] text-ink-2">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-full bg-surface-2 px-4 text-[13px] font-medium text-ink hover:bg-surface-3"
        >
          <RotateCw className="size-3.5" strokeWidth={2.25} />
          Try again
        </button>
      )}
    </div>
  );
}
