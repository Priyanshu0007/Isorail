"use client";

import { ArrowUpRight, Check, Footprints, RouteOff, type LucideIcon } from "lucide-react";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

import type { Moment, TimedStop } from "@/app/[city]/map/_lib/nav/trip-plan";
import type { LiveTrip } from "@/app/[city]/map/_lib/nav/use-live-trip";
import { cx } from "@/lib/cx";
import { formatDistance, formatDuration, inkOn, plural, shortName } from "@/lib/format";
import type { Line, Station } from "@/lib/metro/types";

interface NavCardProps {
  live: LiveTrip;
  linesById: Map<string, Line>;
  stationsById: Map<string, Station>;
  /** The rider says they are this many seconds into the trip. */
  onPutAt: (s: number) => void;
  onReplan: () => void;
  onDone: () => void;
}

interface Sign {
  /** The line it is about. Without one the sign is in ink. */
  line?: Line;
  icon?: LucideIcon;
  title: string;
  detail: string;
  platform?: string;
  action?: { label: string; onClick: () => void };
  /** Directions to a place outside the metro. */
  link?: string;
}

/** The one thing to do now, like a station sign in the colour of the line it is about. */
export function NavCard({ live, linesById, stationsById, onPutAt, onReplan, onDone }: NavCardProps) {
  const { moment } = live;
  const { phase, stops, next } = moment;
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), []);
  const sign = live.astray
    ? {
        icon: RouteOff,
        title: "You’re off this route",
        detail: "This train is taking you somewhere else.",
        action: { label: "Plan again from here", onClick: onReplan },
      }
    : signFor({ live, linesById, stationsById, onPutAt, onDone });

  const toGo = stops.length - next;
  // Worth a buzz in the pocket: the next stop is theirs, or they have to do something.
  const alert =
    phase === "ride"
      ? toGo === 1 && `off:${stops.at(-1)!.stationId}`
      : phase !== "approach" && phase !== "board" && `${phase}:${moment.spot.part}`;
  useEffect(() => {
    if (alert) navigator.vibrate?.([180, 90, 180]);
  }, [alert]);

  const { line, icon: Icon, title, detail, platform, action, link } = sign;
  const paint = line ? ({ "--sign": line.color, "--on-sign": inkOn(line.color) } as CSSProperties) : undefined;
  const riding = phase === "ride" && !live.astray;
  return (
    <SignFrame style={paint}>
      <div className="flex gap-3.5">
        <span aria-hidden="true" className="grid h-9 min-w-11 shrink-0 place-items-center rounded-lg bg-(--on-sign) px-2 text-[17px] font-bold tracking-wide text-(--sign)">
          {Icon ? <Icon className="size-5" strokeWidth={2.25} /> : line?.code}
        </span>
        <div className="min-w-0 flex-1">
          <h1 ref={headingRef} tabIndex={-1} className="text-2xl leading-[1.17] font-semibold tracking-[-0.015em] text-balance">{title}</h1>
          <p className="mt-1.5 text-[17px] leading-snug font-medium text-pretty tabular-nums">{detail}</p>
          {platform && <p className="text-[17px] leading-snug font-medium">{platform}</p>}
        </div>
      </div>

      {riding && <Strip stops={stops} moment={moment} stationsById={stationsById} />}

      {(action || link) && (
        <div className="mt-3.5 flex gap-2">
          {link && (
            <a
              href={link}
              target="_blank"
              rel="noreferrer"
              className="flex h-12 flex-1 items-center justify-center gap-1 rounded-full bg-(--on-sign) px-4 text-[15px] font-semibold whitespace-nowrap text-(--sign) transition-[opacity,scale] duration-150 ease-out hover:opacity-90 focus-visible:outline-(--on-sign) active:scale-[0.97]"
            >
              Directions
              <ArrowUpRight aria-hidden="true" className="size-4.5" strokeWidth={2.25} />
            </a>
          )}
          {action && (
            <button
              type="button"
              onClick={action.onClick}
              className={cx(
                "h-12 flex-1 rounded-full px-4 text-[15px] font-semibold whitespace-nowrap transition-[opacity,scale] duration-150 ease-out hover:opacity-90 focus-visible:outline-(--on-sign) active:scale-[0.97]",
                link ? "border-[1.5px] border-(--on-sign)" : "bg-(--on-sign) text-(--sign)",
              )}
            >
              {action.label}
            </button>
          )}
        </div>
      )}

      {/* Only what changes from stop to stop; the minutes would be read out all the time. */}
      <p role="status" className="sr-only">
        {line && `${line.name}. `}
        {title}.{riding && ` Next stop ${nameOf(stationsById, stops[next]!.stationId)}.`}
      </p>
    </SignFrame>
  );
}

/** Shown while a trip that is already under way is planned again. */
export const NavCardLoading = () => (
  <SignFrame>
    <p role="status" className="text-xl font-semibold tracking-[-0.01em]">
      Planning your trip…
    </p>
  </SignFrame>
);

const SignFrame = ({ style, children }: { style?: CSSProperties; children: ReactNode }) => (
  <section
    aria-label="What to do now"
    style={style}
    className="pointer-events-auto rounded-2xl bg-(--sign) p-4 text-(--on-sign) shadow-float transition-[background-color,color] duration-300 ease-out [--on-sign:var(--surface)] [--sign:var(--ink)]"
  >
    {children}
  </section>
);

const nameOf = (stationsById: Map<string, Station>, id: string) => shortName(stationsById.get(id)?.name ?? id);

type SignInput = Pick<NavCardProps, "live" | "linesById" | "stationsById" | "onPutAt" | "onDone">;

function signFor({ live, linesById, stationsById, onPutAt, onDone }: SignInput): Sign {
  const { moment, approach } = live;
  const { phase, part, before, then, stops, next } = moment;
  const name = (id: string) => nameOf(stationsById, id);
  const [first, last] = [stops[0]!, stops.at(-1)!];
  const ride = part.part.kind === "ride" ? part.part : null;
  const line = ride ? linesById.get(ride.lineId) : undefined;
  const onBoard = { label: "I’m on the train", onClick: () => onPutAt(part.startS) };
  const train = {
    detail: ride?.towards ? `Towards ${shortName(ride.towards)}` : (line?.name ?? ""),
    platform: ride?.platform ?? undefined,
  };

  if (phase === "arrived") {
    const sure = live.arrived;
    return {
      icon: Check,
      title: sure ? "You’ve arrived" : `Get off at ${name(last.stationId)}`,
      detail: sure ? name(last.stationId) : "By the timetable, your train is there now.",
      action: { label: "Done", onClick: onDone },
    };
  }
  if (phase === "approach" && approach) {
    const { lat, lng } = stationsById.get(first.stationId)!.location;
    const onFoot = approach.walkS === null ? "" : ` · about ${formatDuration(approach.walkS)} on foot`;
    return {
      icon: Footprints,
      title: `Go to ${name(first.stationId)}`,
      detail: `${formatDistance(approach.distanceM)} away${onFoot}`,
      link: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}${approach.walkS === null ? "" : "&travelmode=walking"}`,
      action: approach.canBoard ? onBoard : undefined,
    };
  }
  if (part.part.kind === "walk") {
    const { distanceM, via, durationS } = part.part;
    return {
      icon: Footprints,
      title: `Walk to ${name(last.stationId)}`,
      detail: `${formatDistance(distanceM)} by the ${via} · about ${formatDuration(durationS)}`,
      action:
        phase === "board"
          ? { label: "I’m on my way", onClick: () => onPutAt(0) }
          : { label: "I’m there", onClick: () => onPutAt(part.endS) },
    };
  }
  if (phase === "board") {
    return { line, title: `Board at ${name(first.stationId)}`, ...train, action: onBoard };
  }
  if (phase === "change") {
    return {
      line,
      title: `${before?.part.kind === "walk" ? "Board" : "Change to"} ${line?.name ?? "the next train"}`,
      ...train,
      action: onBoard,
    };
  }
  const toGo = stops.length - next;
  const verb = then?.part.kind === "ride" ? "Change" : "Get off";
  if (toGo === 1) {
    // The strip already says when, so this is about what comes after.
    const after = then?.part;
    const onto = after?.kind === "ride" ? linesById.get(after.lineId)?.name : undefined;
    return {
      line,
      title: `${verb} next, at ${name(last.stationId)}`,
      detail:
        after?.kind === "walk"
          ? `Then walk to ${name(after.stationIds.at(-1)!)}`
          : after
            ? `To the ${onto ?? "next train"}${after.towards ? ` towards ${shortName(after.towards)}` : ""}`
            : "Your destination",
    };
  }
  return {
    line,
    title: `${verb} at ${name(last.stationId)}`,
    detail: `${plural(toGo, "stop")} · ${formatDuration(last.atS - moment.s)}`,
  };
}

/** With more stops than this the dots would run into each other. */
const MOST_DOTS = 20;

/** The train's stops up to the rider's, lit as they pass, like the map over a carriage door. */
function Strip({ stops, moment, stationsById }: { stops: TimedStop[]; moment: Moment; stationsById: Map<string, Station> }) {
  const { next, s } = moment;
  const [from, to] = [stops[next - 1]!, stops[next]!];
  const along = ((next - 1 + (s - from.atS) / (to.atS - from.atS)) / (stops.length - 1)) * 100;
  return (
    <>
      <div aria-hidden="true" className="relative mx-2 mt-4 h-4">
        <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-(--on-sign)/30" />
        <span className="absolute top-1/2 left-0 h-1 -translate-y-1/2 rounded-full bg-(--on-sign)" style={{ width: `${along}%` }} />
        {(stops.length > MOST_DOTS ? stops.slice(-1) : stops).map((stop) => (
          <span
            key={stop.stationId}
            className={cx(
              "absolute top-1/2 -translate-1/2 rounded-full border-(--on-sign)",
              stop === stops.at(-1) ? "size-4 border-[3.5px]" : "size-2 border-2",
              stop.atS <= s ? "bg-(--on-sign)" : "bg-(--sign)",
            )}
            style={{ left: `${(stops.indexOf(stop) / (stops.length - 1)) * 100}%` }}
          />
        ))}
        <span
          className="absolute top-1/2 size-4 -translate-1/2 rounded-full bg-(--on-sign) ring-3 ring-(--sign)"
          style={{ left: `${along}%` }}
        />
      </div>
      <p className="mt-2.5 flex items-baseline justify-between gap-4 text-[15px] leading-snug tabular-nums">
        <span className="min-w-0">
          Next stop <span className="font-semibold">{nameOf(stationsById, to.stationId)}</span>
        </span>
        <span className="shrink-0 font-semibold">{to.atS - s < 40 ? "Arriving" : formatDuration(to.atS - s)}</span>
      </p>
    </>
  );
}
