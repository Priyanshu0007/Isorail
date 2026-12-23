"use client";

import { cx } from "@/lib/cx";
import { formatDistance, formatDuration, listTickets, plural, sellers } from "@/lib/format";
import { journeyParts } from "@/lib/metro/journey-parts";
import type { Journey, Line, Station } from "@/lib/metro/types";

interface TripResultProps {
  journey: Journey;
  linesById: Map<string, Line>;
  stationsById: Map<string, Station>;
  /** True while the answer for a newer pick is on its way. */
  stale: boolean;
}

/** The answer in words: time and fare, then a rail with each train and change. */
export function TripResult({ journey, linesById, stationsById, stale }: TripResultProps) {
  const nameOf = (id: string) => stationsById.get(id)?.name ?? id;
  const official = journey.source === "official";
  const tickets = journey.fare?.tickets ?? [];
  const walkOnly = journey.legs.length === 0;
  return (
    <div aria-live="polite" aria-busy={stale} className={cx("transition-opacity", stale && "opacity-45")}>
      <p className="font-display text-[2rem] leading-none font-bold tracking-[-0.01em] tabular-nums">
        {formatDuration(journey.durationS)}
        {journey.fare && <span className="ml-4">₹{journey.fare.amount}</span>}
      </p>
      <p className="mt-2 text-base text-ink-2 tabular-nums">
        {walkOnly ? (
          "The two stations are a short walk apart. No train or ticket needed."
        ) : (
          <>
            {plural(journey.stationCount, "stop")},{" "}
            {journey.interchanges === 0 ? "no changes" : plural(journey.interchanges, "change")}.{" "}
            {tickets.length > 1 && `${listTickets(tickets)}. `}
            {official
              ? `Time and fare from ${sellers(tickets)}.`
              : journey.fare && !journey.fare.estimated
                ? `Fare from ${sellers(tickets)}, time estimated.`
                : "Time and fare are estimates."}
          </>
        )}
      </p>

      <ol className="mt-6" aria-label="Route">
        {journeyParts(journey).map((leg, i) => {
          if (leg.kind === "walk") {
            return (
              <li key={`walk-${i}`} className="relative pb-6 pl-11">
                <span
                  aria-hidden="true"
                  className="absolute top-8 bottom-1 left-2.5 border-l-6 border-dotted border-ink-3"
                />
                <Node />
                <p className="font-display text-[21px] leading-[1.3] font-semibold">{nameOf(leg.fromStationId)}</p>
                <p className="mt-0.5 text-base leading-normal text-ink">Walk to {nameOf(leg.toStationId)}</p>
                <p className="text-base leading-normal text-ink-2 tabular-nums">
                  {formatDistance(leg.distanceM)} by the {leg.via}, about {formatDuration(leg.durationS)}
                </p>
              </li>
            );
          }
          const line = linesById.get(leg.lineId);
          return (
            <li key={`${leg.lineId}-${i}`} className="relative pb-6 pl-11">
              <span
                aria-hidden="true"
                className="absolute top-3 -bottom-3 left-[7px] w-3"
                style={{ backgroundColor: line?.color }}
              />
              <Node />
              <p className="font-display text-[21px] leading-[1.3] font-semibold">{nameOf(leg.stationIds[0]!)}</p>
              <p className="mt-0.5 text-base leading-normal text-ink">
                {leg.staysOn && "Stay on the train, now on "}
                {line?.name}
                {leg.towards && <span className="text-ink-2"> towards {leg.towards}</span>}
              </p>
              <p className="text-base leading-normal text-ink-2 tabular-nums">
                {plural(leg.stationIds.length - 1, "stop")}, {formatDuration(leg.durationS)}
                {leg.platform && `, ${leg.platform.replace(/^Platform No\.\s*/i, "platform ")}`}
              </p>
            </li>
          );
        })}
        <li className="relative pl-11">
          <Node />
          <p className="font-display text-[21px] leading-[1.3] font-semibold">{nameOf(journey.toStationId)}</p>
        </li>
      </ol>
    </div>
  );
}

function Node() {
  return (
    <span
      aria-hidden="true"
      className="absolute top-0 left-0 z-10 size-[1.625rem] rounded-full border-[5px] border-ink bg-surface"
    />
  );
}
