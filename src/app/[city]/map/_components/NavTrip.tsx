"use client";

import { Clock3, Footprints, LocateFixed } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

import type { LiveTrip } from "@/app/[city]/map/_lib/nav/use-live-trip";
import { LineBadge } from "@/components/LineBadge";
import { cx } from "@/lib/cx";
import { formatClock, formatDistance, formatDuration, plural } from "@/lib/format";
import type { Journey, JourneyWalk, Line, Station } from "@/lib/metro/types";

import { WalkRail } from "./JourneyDetails";

interface NavFiguresProps {
  live: LiveTrip;
  journey: Journey;
  onEnd: () => void;
}

/** Why the times are what they are: whose clock they go by, and from when. */
function basis({ moment, approach, signal, astray, awayM, accuracyM }: LiveTrip): string {
  if (astray) return "These are for the route you left";
  if (approach) return approach.walkS === null ? "Arrival leaves out your way to the station" : "Arrival includes your walk to the station";
  if (moment.phase === "board") return "Arrival if your train leaves now";
  switch (signal) {
    case "location":
      return "Following your location";
    case "beside":
      return `You’re ${formatDistance(awayM ?? 0)} off the line, so the trip waits`;
    case "finding":
      return "Finding your location…";
    case "vague":
      return `Your location is only known to ${formatDistance(accuracyM ?? 0)}, so this goes by the timetable`;
    case "lost":
      return "No signal here, so this goes by the timetable";
    case "off":
      return "Location is off, so this goes by the timetable";
  }
}

/** When the rider gets there and what is left until then. It stays in view while the stops scroll. */
export function NavFigures({ live, journey, onEnd }: NavFiguresProps) {
  const { moment, plan, approach, arriveAt, now } = live;
  const over = moment.phase === "arrived";
  const trains = plan.parts.filter(({ part }) => part.kind === "ride" && !part.staysOn);
  const changes = trains.slice(1).filter((train) => train.startS > moment.s).length;
  const located = live.signal === "location" || live.signal === "beside" || live.signal === "finding";
  const Icon = located ? LocateFixed : Clock3;
  return (
    <div className="sticky top-0 z-10 bg-surface px-5 pt-4 pb-3 max-md:pt-1">
      <div className="flex items-start justify-between gap-3">
        <dl className="flex gap-6 max-[23rem]:gap-4">
          <Figure
            label={
              live.arrived
                ? "Arrived"
                : journey.source === "official" && !approach
                  ? "Arrival"
                  : "Est. arrival"
            }
            value={formatClock(arriveAt)}
          />
          {!over && <Figure label="Left" value={formatDuration((arriveAt - now) / 1000)} />}
        </dl>
        {!over && (
          <button
            type="button"
            onClick={onEnd}
            className="-mr-1 h-11 shrink-0 rounded-full bg-surface-2 px-5 text-[15px] font-semibold text-ink transition-[background-color,scale] duration-150 ease-out hover:bg-surface-3 active:scale-[0.97]"
          >
            End
          </button>
        )}
      </div>
      <p className="mt-2.5 text-[15px] leading-5 font-medium text-ink tabular-nums">
        {!over && `${plural(moment.stopsLeft, "stop")} left · ${changes === 0 ? "No changes" : plural(changes, "change")}`}
        {!over && journey.fare && " · "}
        {journey.fare && `₹${journey.fare.amount}${journey.fare.estimated ? " est." : ""} fare`}
      </p>
      {!over && (
        <p className="mt-1 flex items-start gap-1.5 text-[13px] leading-[1.125rem] text-ink-2">
          <Icon aria-hidden="true" className={cx("mt-px size-4 shrink-0", located && "text-accent")} strokeWidth={2} />
          {basis(live)}
        </p>
      )}
    </div>
  );
}

const Figure = ({ label, value }: { label: string; value: string }) => (
  <div className="flex flex-col-reverse">
    <dt className="mt-1 text-[13px] leading-4 text-ink-2">{label}</dt>
    <dd className="text-[26px] leading-none font-semibold tracking-[-0.02em] whitespace-nowrap text-ink tabular-nums max-[23rem]:text-[22px]">
      {value}
    </dd>
  </div>
);

interface NavStopsProps {
  live: LiveTrip;
  linesById: Map<string, Line>;
  stationsById: Map<string, Station>;
  /** On phones the list opens; on a desktop it always is. */
  open: boolean;
  onPutAt: (s: number) => void;
}

interface StopRow {
  stationId: string;
  atS: number;
  /** The line it is reached by, and the one it is left by. */
  in?: Line;
  out?: Line;
  /** The rider gets on, off or over here. */
  node: boolean;
  note?: { line: Line; text: string };
  walk?: JourneyWalk;
}

function rowsOf({ plan }: LiveTrip, linesById: Map<string, Line>): StopRow[] {
  const rows: StopRow[] = [];
  for (const { part, stopAtS } of plan.parts) {
    const line = part.kind === "ride" ? linesById.get(part.lineId) : undefined;
    part.stationIds.forEach((stationId, i) => {
      const edge = i === 0 || i === part.stationIds.length - 1;
      const previous = rows.at(-1);
      // Where one part ends the next begins: one station, one row.
      const row = i === 0 && previous?.stationId === stationId ? previous : { stationId, atS: stopAtS[i]!, node: edge };
      if (row !== previous) rows.push(row);
      if (i > 0) row.in = line;
      if (i < part.stationIds.length - 1) row.out = line;
      if (i > 0 || !line || part.kind !== "ride") return;
      row.note = { line, text: part.staysOn ? `Stay on, now ${line.name}` : part.towards ? `Towards ${part.towards}` : line.name };
    });
    if (part.kind === "walk") rows.at(-2)!.walk = part;
  }
  return rows;
}

/**
 * Every stop of the trip with its time. Where the rider's location can't say which one they are at,
 * tapping it does.
 */
export function NavStops({ live, linesById, stationsById, open, onPutAt }: NavStopsProps) {
  const { moment, plan, signal } = live;
  const { s, phase } = moment;
  const rows = rowsOf(live, linesById);
  const waiting = phase === "approach" || phase === "board";
  const here = waiting ? 0 : Math.max(0, rows.findLastIndex((row) => row.atS <= s));
  const tappable = signal !== "location" && signal !== "finding" && phase !== "arrived" && !live.astray;
  const hereRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    // A phone's list opens at the rider; from then on it only moves when they would leave it.
    hereRef.current?.scrollIntoView({ block: "nearest" });
  }, [open, here]);

  return (
    <>
      {tappable && (
        <p className="px-5 pt-1 pb-2 text-[13px] text-pretty text-ink-2">Somewhere else? Tap the stop you’re at.</p>
      )}
      <ol aria-label="Stops" className="pb-3">
        {rows.map((row, i) => {
          const next = rows[i + 1];
          const passed = i < here;
          const t = i === here && next ? Math.min(1, Math.max(0, (s - row.atS) / (next.atS - row.atS))) : 0;
          return (
            // Clear of the figures, which stay on top of the list.
            <li key={`${row.stationId}:${i}`} ref={i === here ? hereRef : undefined} className="scroll-mt-40 scroll-mb-12">
              <StopLine
                label={`I’m at ${stationsById.get(row.stationId)?.name ?? row.stationId}`}
                current={i === here}
                onTap={tappable ? () => onPutAt(Math.min(row.atS, plan.totalS)) : undefined}
              >
                <StopRail row={row} passed={passed} rider={i === here && !waiting && phase !== "arrived" ? t : null} />
                <span className="min-w-0 py-2.5">
                  <span
                    className={cx(
                      "block text-[15px] leading-5",
                      row.node ? "font-semibold" : "font-normal",
                      passed ? "text-ink-3" : "text-ink",
                    )}
                  >
                    {stationsById.get(row.stationId)?.name ?? row.stationId}
                  </span>
                  {row.note && (
                    <span className="mt-1 flex items-center gap-2 text-[13px] text-ink-2">
                      <LineBadge line={row.note.line} />
                      {row.note.text}
                    </span>
                  )}
                </span>
                <span className="py-2.5 text-[14px] leading-5 text-ink-2 tabular-nums">
                  {i > here || (i === here && t === 0 && !waiting) ? formatClock(live.arriveAt - (plan.totalS - row.atS) * 1000) : ""}
                </span>
              </StopLine>
              {row.walk && (
                <div className="grid grid-cols-[2rem_1fr] gap-x-3 px-4">
                  <WalkRail />
                  <p className="flex items-center gap-2 py-2 text-[13px] text-ink-2 tabular-nums">
                    <Footprints aria-hidden="true" className="size-4 shrink-0" strokeWidth={2} />
                    Walk by the {row.walk.via} · about {formatDuration(row.walk.durationS)}
                  </p>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}

interface StopLineProps {
  label: string;
  current: boolean;
  /** Without it the stop is only there to read. */
  onTap?: () => void;
  children: ReactNode;
}

function StopLine({ label, current, onTap, children }: StopLineProps) {
  const row = "grid min-h-11 w-full grid-cols-[2rem_1fr_auto] gap-x-3 px-4 text-left";
  const step = current ? "step" : undefined;
  if (!onTap) {
    return (
      <div aria-current={step} className={row}>
        {children}
      </div>
    );
  }
  return (
    <button
      type="button"
      aria-label={label}
      aria-current={step}
      onClick={onTap}
      className={cx(row, "scroll-mt-40 scroll-mb-12 transition-colors hover:bg-surface-2 focus-visible:-outline-offset-2")}
    >
      {children}
    </button>
  );
}

/** One stop's stretch of the line. `rider` is how far they are to the next stop, or null when they aren't here. */
function StopRail({ row, passed, rider }: { row: StopRow; passed: boolean; rider: number | null }) {
  const track = "absolute left-1/2 w-1.5 -translate-x-1/2";
  return (
    <span aria-hidden="true" className="relative block">
      {row.in && (
        <span className={cx(track, "top-0 h-5", (passed || rider !== null) && "opacity-30")} style={{ backgroundColor: row.in.color }} />
      )}
      {row.out && <span className={cx(track, "top-5 bottom-0", passed && "opacity-30")} style={{ backgroundColor: row.out.color }} />}
      <span
        className={cx(
          "absolute top-5 left-1/2 -translate-1/2 rounded-full bg-surface",
          row.node ? "size-4 border-[3.5px]" : "size-2.5 border-2",
          row.node && (passed ? "border-ink-3" : "border-ink"),
        )}
        style={row.node ? undefined : { borderColor: (row.out ?? row.in)?.color }}
      />
      {rider !== null && (
        // Each row's node sits at the same height, so one row further is the next stop.
        <span
          className="absolute left-1/2 z-1 size-5 -translate-1/2 rounded-full border-[3px] border-surface bg-accent shadow-float"
          style={{ top: `calc(1.25rem + ${rider * 100}%)` }}
        />
      )}
    </span>
  );
}
