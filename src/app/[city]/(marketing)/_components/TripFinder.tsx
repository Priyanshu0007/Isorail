"use client";

import { ArrowUpDown } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";

import { StationField } from "@/components/StationField";
import { api, isNoRoute } from "@/lib/api";
import type { City, Diagram, Journey, Line, Station, WalkLink } from "@/lib/metro/types";

import { SchematicMap } from "./SchematicMap";
import { TripResult } from "./TripResult";

interface TripFinderProps {
  city: City;
  lines: Line[];
  stations: Station[];
  walks: WalkLink[];
  diagram: Diagram;
  /** Shown, and drawn into the page's HTML, before anything is picked. */
  example: Journey;
  /** The headline and the line under it. */
  children: ReactNode;
}

/** The hero: a working From/To, the diagram that answers it, and the route in words. */
export function TripFinder({ city, lines, stations, walks, diagram, example, children }: TripFinderProps) {
  const [fromId, setFromId] = useState<string | null>(example.fromStationId);
  const [toId, setToId] = useState<string | null>(example.toStationId);
  // The last trip that was answered stays on screen while the next one loads.
  const [journey, setJourney] = useState(example);
  const [failed, setFailed] = useState<{ key: string; error: Error } | null>(null);
  const [attempt, setAttempt] = useState(0);

  const linesById = useMemo(() => new Map(lines.map((l) => [l.id, l])), [lines]);
  const stationsById = useMemo(() => new Map(stations.map((s) => [s.id, s])), [stations]);

  const key = fromId && toId && fromId !== toId ? `${fromId}|${toId}|${attempt}` : null;
  useEffect(() => {
    if (!key) return;
    const [from, to] = key.split("|") as [string, string];
    const ac = new AbortController();
    api
      .journey(city.id, from, to, "fastest", ac.signal)
      .then((answer) => {
        setJourney(answer);
        setFailed(null);
      })
      .catch((err: Error) => {
        if (!ac.signal.aborted) setFailed({ key, error: err });
      });
    return () => ac.abort();
  }, [city.id, key]);

  const answered = journey.fromStationId === fromId && journey.toStationId === toId;
  const error = failed?.key === key ? failed.error : null;
  const noRoute = error !== null && isNoRoute(error);

  return (
    <section
      aria-label="Plan a trip"
      className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,31rem)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:pl-[max(3.5rem,calc(50vw-44rem))]"
    >
      <div className="relative z-10 px-5 pt-9 pb-2 sm:px-8 lg:px-0 lg:pt-12">
        {children}

        <div className="mt-6 flex items-center gap-4 lg:mt-7">
          <div className="min-w-0 flex-1">
            <StationField
              look="line"
              label="From"
              placeholder="Starting station"
              value={fromId}
              stations={stations}
              linesById={linesById}
              onChange={setFromId}
            />
            <StationField
              look="line"
              label="To"
              placeholder="Destination"
              value={toId}
              stations={stations}
              linesById={linesById}
              onChange={setToId}
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setFromId(toId);
              setToId(fromId);
            }}
            disabled={!fromId && !toId}
            aria-label="Swap the two stations"
            className="grid size-13 shrink-0 place-items-center rounded-full bg-ink text-surface transition-[background-color,scale] hover:bg-accent active:scale-95 disabled:opacity-40"
          >
            <ArrowUpDown className="size-5" strokeWidth={2.5} />
          </button>
        </div>
        <p className="mt-3 text-[15px] text-ink-2">You can also pick a destination on the diagram.</p>
      </div>

      <div className="relative mt-3 h-[clamp(20rem,48svh,27rem)] lg:sticky lg:top-0 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:h-[max(40rem,calc(100svh-4.5rem))]">
        <SchematicMap
          metro={city.metro}
          diagram={diagram}
          lines={lines}
          walks={walks}
          linesById={linesById}
          stationsById={stationsById}
          journey={journey}
          onPick={(id) => {
            if (id !== fromId) setToId(id);
          }}
        />
      </div>

      <div className="px-5 pt-5 pb-14 sm:px-8 lg:px-0 lg:pt-7">
        {error ? (
          <div role="alert">
            <p className="font-display text-[21px] font-semibold">
              {noRoute ? "No metro between these two" : "This trip didn’t load"}
            </p>
            <p className="mt-1 text-base text-ink-2">{error.message}</p>
            {!noRoute && (
              <button
                type="button"
                onClick={() => setAttempt((n) => n + 1)}
                className="mt-4 h-12 rounded-md bg-ink px-5 text-base font-semibold text-surface hover:bg-accent"
              >
                Try again
              </button>
            )}
          </div>
        ) : !key ? (
          <p className="text-[17px] text-ink-2">
            {fromId && fromId === toId
              ? "Both ends are the same station. Pick a different one to see a route."
              : "Pick both stations, or tap one on the diagram, to see a route."}
          </p>
        ) : (
          <>
            <TripResult journey={journey} linesById={linesById} stationsById={stationsById} stale={!answered} />
            <Link
              href={`/${city.id}/map?from=${fromId}&to=${toId}`}
              className="mt-7 flex h-13 items-center justify-center rounded-md bg-ink px-6 text-[17px] font-semibold text-surface transition-[background-color,scale] hover:bg-accent active:scale-[0.98] sm:inline-flex"
            >
              See it on the city map
            </Link>
          </>
        )}
      </div>
    </section>
  );
}
