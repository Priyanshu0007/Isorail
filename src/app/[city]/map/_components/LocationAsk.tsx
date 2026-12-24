"use client";

import { LoaderCircle, LocateFixed, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";

import type { LocationProblem } from "@/app/[city]/map/_lib/nav/location";
import { formatDistance } from "@/lib/format";
import type { CitySummary } from "@/lib/metro/types";

export interface LocationRequest {
  /** What it is for: starting the planned trip, or finding the station to plan one from. */
  wanted: "go" | "plan";
  state:
    | { kind: "explain" | "asking" | LocationProblem }
    /** The rider isn't near this metro, but may be near another one. */
    | { kind: "far"; station: string; distanceM: number; here: CitySummary | undefined };
}

interface LocationAskProps {
  request: LocationRequest;
  metro: string;
  onAllow: () => void;
  /** Goes on without a location. */
  onSkip: () => void;
  onClose: () => void;
}

function copyFor({ wanted, state }: LocationRequest, metro: string): { title: string; body: string } {
  const without =
    wanted === "go"
      ? "Without it, the trip follows the timetable and you tap the stop you’re at."
      : "Or choose the station you’re starting from yourself.";
  switch (state.kind) {
    case "explain":
      return {
        title: "Use your location to navigate",
        body: "Isorail finds the station nearest to you and follows you along the trip. Your location isn’t sent to us.",
      };
    case "asking":
      return { title: "Finding you…", body: "If your browser asks to use your location, choose Allow." };
    case "denied":
      return {
        title: "Location is blocked",
        body: `Allow it for this site in your browser’s settings, then try again. ${without}`,
      };
    case "unavailable":
      return { title: "Couldn’t find you", body: `No location came back. Try again near a window or outdoors. ${without}` };
    case "far":
      return {
        title: `You’re not near the ${metro}`,
        body: `Its nearest station, ${state.station}, is ${formatDistance(state.distanceM)} away. Choose where your trip starts instead.`,
      };
  }
}

/** Says what the location is for before the browser asks, and what to do when there is none. */
export function LocationAsk({ request, metro, onAllow, onSkip, onClose }: LocationAskProps) {
  const { wanted, state } = request;
  const { title, body } = copyFor(request, metro);
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), []);

  const asking = state.kind === "asking";
  const here = state.kind === "far" ? state.here : undefined;
  const primary =
    "flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-accent px-5 text-[15px] font-semibold whitespace-nowrap text-accent-ink transition-[opacity,scale] duration-150 ease-out hover:opacity-90 active:scale-[0.97] disabled:opacity-70 disabled:active:scale-100";
  const secondary =
    "h-12 flex-1 rounded-full bg-surface-2 px-5 text-[15px] font-medium whitespace-nowrap text-ink transition-[background-color,scale] duration-150 ease-out hover:bg-surface-3 active:scale-[0.97]";
  return (
    <div className="px-5 pt-4 pb-5">
      <div className="flex items-start justify-between gap-3">
        <h2 ref={headingRef} tabIndex={-1} className="text-[19px] leading-6 font-semibold tracking-[-0.01em] text-balance text-ink">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="-mt-1 -mr-2 grid size-9 shrink-0 place-items-center rounded-full text-ink-2 pointer-coarse:size-11 hover:bg-surface-2 hover:text-ink"
        >
          <X className="size-5" strokeWidth={2} />
        </button>
      </div>
      <p role="status" className="mt-1.5 text-[15px] leading-[1.45] text-pretty text-ink-2">
        {body}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {here && (
          <Link href={`/${here.id}/map`} className={primary}>
            Open {here.metro}
          </Link>
        )}
        {state.kind !== "far" && (
          <button type="button" onClick={onAllow} disabled={asking} className={primary}>
            {asking ? (
              <LoaderCircle aria-hidden="true" className="size-4.5 animate-spin" strokeWidth={2.25} />
            ) : (
              <LocateFixed aria-hidden="true" className="size-4.5" strokeWidth={2.25} />
            )}
            {asking ? "Finding you…" : state.kind === "explain" ? "Allow location" : "Try again"}
          </button>
        )}
        <button type="button" onClick={onSkip} className={state.kind === "far" && !here ? primary : secondary}>
          {wanted === "go" ? "Go without it" : "Choose a station"}
        </button>
      </div>
    </div>
  );
}
