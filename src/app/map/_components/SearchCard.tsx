"use client";

import { ArrowUpDown } from "lucide-react";
import Link from "next/link";
import type { RefObject } from "react";

import { cx } from "@/lib/cx";
import type { Line, RouteMode, Station } from "@/lib/metro/types";

import { StationField } from "@/components/StationField";

interface SearchCardProps {
  stations: Station[];
  linesById: Map<string, Line>;
  loading: boolean;
  fromId: string | null;
  toId: string | null;
  mode: RouteMode;
  onFromChange: (id: string | null) => void;
  onToChange: (id: string | null) => void;
  onSwap: () => void;
  onModeChange: (mode: RouteMode) => void;
  onLocate: () => Promise<void>;
  toInputRef: RefObject<HTMLInputElement | null>;
  cardRef: RefObject<HTMLDivElement | null>;
}

const MODES: { value: RouteMode; label: string }[] = [
  { value: "fastest", label: "Fastest" },
  { value: "least-interchanges", label: "Fewest changes" },
];

export function SearchCard({
  stations,
  linesById,
  loading,
  fromId,
  toId,
  mode,
  onFromChange,
  onToChange,
  onSwap,
  onModeChange,
  onLocate,
  toInputRef,
  cardRef,
}: SearchCardProps) {
  return (
    <div ref={cardRef} className="pointer-events-auto rounded-2xl bg-surface p-3 shadow-float">
      <div className="mb-2 flex items-center justify-between gap-3 pl-1">
        <h1 className="truncate text-[15px] font-semibold tracking-[-0.01em] text-ink">
          <Link href="/" className="-my-3 inline-block rounded-sm py-3 underline-offset-4 hover:underline">
            Isorail
          </Link>
          <span className="font-normal text-ink-2 max-sm:sr-only"> · Delhi Metro</span>
        </h1>
        <div role="radiogroup" aria-label="Route preference" className="flex rounded-full bg-surface-2 p-0.5">
          {MODES.map((m) => (
            <button
              key={m.value}
              type="button"
              role="radio"
              aria-checked={mode === m.value}
              onClick={() => onModeChange(m.value)}
              className={cx(
                "h-7 whitespace-nowrap rounded-full px-3 text-[13px] font-medium transition-colors",
                mode === m.value ? "bg-surface text-ink shadow-sm" : "text-ink-2 hover:text-ink",
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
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
    </div>
  );
}
