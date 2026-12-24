"use client";

import { ArrowUpDown, Navigation } from "lucide-react";
import Link from "next/link";
import type { RefObject } from "react";

import { cx } from "@/lib/cx";
import type { City, CitySummary, Line, RouteMode, Station } from "@/lib/metro/types";

import { CitySwitcher } from "@/components/CitySwitcher";
import { StationField } from "@/components/StationField";

interface SearchCardProps {
  city: City;
  cities: CitySummary[];
  stations: Station[];
  linesById: Map<string, Line>;
  loading: boolean;
  fromId: string | null;
  toId: string | null;
  mode: RouteMode;
  /** Off where no trip needs a change, so both route preferences give the same answer. */
  offerModes: boolean;
  onFromChange: (id: string | null) => void;
  onToChange: (id: string | null) => void;
  onSwap: () => void;
  onModeChange: (mode: RouteMode) => void;
  onLocate: () => Promise<void>;
  /** Starts a trip from wherever the rider is. */
  onNavigate: () => void;
  fromInputRef: RefObject<HTMLInputElement | null>;
  toInputRef: RefObject<HTMLInputElement | null>;
  cardRef: RefObject<HTMLDivElement | null>;
}

const MODES: { value: RouteMode; label: string }[] = [
  { value: "fastest", label: "Fastest" },
  { value: "least-interchanges", label: "Fewest changes" },
];

export function SearchCard({
  city,
  cities,
  stations,
  linesById,
  loading,
  fromId,
  toId,
  mode,
  offerModes,
  onFromChange,
  onToChange,
  onSwap,
  onModeChange,
  onLocate,
  onNavigate,
  fromInputRef,
  toInputRef,
  cardRef,
}: SearchCardProps) {
  return (
    <div ref={cardRef} className="pointer-events-auto rounded-2xl bg-surface p-3 shadow-float">
      <div className="relative mb-2 flex items-center justify-between gap-1 pl-1">
        <h1 className="sr-only">{city.metro} map</h1>
        <div className="flex min-w-0 items-center gap-0.5">
          <Link
            href={`/${city.id}`}
            // Phones have no room for it beside the route preference; the city list leads home too.
            className={cx(
              "-my-3 rounded-sm py-3 text-[15px] font-semibold tracking-[-0.01em] text-ink underline-offset-4 hover:underline",
              offerModes && "max-sm:hidden",
            )}
          >
            Isorail
          </Link>
          <CitySwitcher cities={cities} cityId={city.id} to="map" look="sheet" />
        </div>
        {offerModes && (
          <div role="radiogroup" aria-label="Route preference" className="flex shrink-0 rounded-full bg-surface-2 p-0.5">
            {MODES.map((m) => (
              <button
                key={m.value}
                type="button"
                role="radio"
                aria-checked={mode === m.value}
                onClick={() => onModeChange(m.value)}
                className={cx(
                  "h-7 whitespace-nowrap rounded-full px-2.5 text-[13px] max-[23rem]:px-1.5 max-[23rem]:text-[12px] font-medium transition-colors",
                  mode === m.value ? "bg-surface text-ink shadow-sm" : "text-ink-2 hover:text-ink",
                )}
              >
                {m.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        {/* Start dot, a dotted connector and the destination pin, as on a directions card. */}
        <div aria-hidden="true" className="flex w-5 shrink-0 flex-col items-center gap-1 self-stretch py-4">
          <span className="size-3 rounded-full border-[3px] border-accent bg-surface" />
          <span className="w-0 flex-1 border-l-2 border-dotted border-ink-3" />
          <svg viewBox="0 0 12 16" className="h-4 w-3 text-ink">
            <path d="M6 15.5S11.5 10 11.5 6a5.5 5.5 0 0 0-11 0c0 4 5.5 9.5 5.5 9.5Z" fill="currentColor" />
            <circle cx="6" cy="6" r="2" fill="var(--surface)" />
          </svg>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <StationField
            label="Starting station"
            placeholder="Choose starting station"
            value={fromId}
            stations={stations}
            linesById={linesById}
            onChange={onFromChange}
            onLocate={onLocate}
            inputRef={fromInputRef}
            loading={loading}
          />
          <StationField
            label="Destination"
            placeholder="Choose destination"
            value={toId}
            stations={stations}
            linesById={linesById}
            onChange={onToChange}
            inputRef={toInputRef}
            loading={loading}
          />
        </div>

        <button
          type="button"
          onClick={onSwap}
          disabled={!fromId && !toId}
          aria-label="Swap starting station and destination"
          className="grid size-10 shrink-0 place-items-center rounded-full text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink disabled:opacity-40 disabled:hover:bg-transparent"
        >
          <ArrowUpDown className="size-5" strokeWidth={2} />
        </button>
      </div>

      {/* Once there is a start, the way into navigation is on the planned trip. */}
      {!fromId && (
        <button
          type="button"
          onClick={onNavigate}
          disabled={loading}
          className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-accent px-5 text-[15px] font-semibold text-accent-ink transition-[opacity,scale] duration-150 ease-out hover:opacity-90 active:scale-[0.97] disabled:opacity-50 disabled:active:scale-100"
        >
          <Navigation aria-hidden="true" className="size-4.5 fill-current" />
          Navigate from my location
        </button>
      )}
    </div>
  );
}
