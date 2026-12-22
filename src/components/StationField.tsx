"use client";

import { LoaderCircle, LocateFixed, X } from "lucide-react";
import { useId, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from "react";

import { cx } from "@/lib/cx";
import { linesOf } from "@/lib/format";
import { searchStations } from "@/lib/metro/search";
import type { Line, Station } from "@/lib/metro/types";

import { LineBadge } from "./LineBadge";

interface StationFieldProps {
  label: string;
  placeholder: string;
  value: string | null;
  stations: Station[];
  linesById: Map<string, Line>;
  onChange: (stationId: string | null) => void;
  /** Offers "nearest station" as the first suggestion. */
  onLocate?: () => Promise<void>;
  inputRef?: RefObject<HTMLInputElement | null>;
  loading?: boolean;
  /** `box` is the map's filled input; `line` is the landing page's labelled, underlined row. */
  look?: "box" | "line";
}

type Option = { kind: "locate" } | { kind: "station"; station: Station };

export function StationField({
  label,
  placeholder,
  value,
  stations,
  linesById,
  onChange,
  onLocate,
  inputRef,
  loading,
  look = "box",
}: StationFieldProps) {
  const listId = useId();
  const ownRef = useRef<HTMLInputElement>(null);
  const input = inputRef ?? ownRef;
  const [query, setQuery] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const [locating, setLocating] = useState(false);

  const selected = value ? stations.find((s) => s.id === value) : undefined;
  const open = query !== null;
  const text = query ?? selected?.name ?? "";
  // Showing the chosen name in the box shouldn't filter the list down to it.
  const filter = query === selected?.name ? "" : (query ?? "");

  const options = useMemo<Option[]>(() => {
    if (!open) return [];
    const found = searchStations(stations, filter, filter ? 40 : stations.length);
    const list: Option[] = found.map((station) => ({ kind: "station", station }));
    return onLocate && !filter ? [{ kind: "locate" }, ...list] : list;
  }, [open, stations, filter, onLocate]);

  const close = () => {
    setQuery(null);
    setActive(0);
  };

  const choose = async (option: Option | undefined) => {
    if (!option) return;
    if (option.kind === "station") {
      onChange(option.station.id);
      close();
      input.current?.blur();
      return;
    }
    setLocating(true);
    try {
      await onLocate?.();
      close();
      input.current?.blur();
    } finally {
      setLocating(false);
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) setQuery(text);
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (options.length ? (i + step + options.length) % options.length : 0));
    } else if (e.key === "Enter" && open) {
      e.preventDefault();
      void choose(options[active]);
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      close();
    }
  };

  const activeId = open && options[active] ? `${listId}-${active}` : undefined;

  return (
    <div className="relative min-w-0 flex-1">
      <div
        className={cx(
          "flex items-center transition-colors",
          look === "box"
            ? "h-11 rounded-xl bg-surface-2 focus-within:bg-surface focus-within:ring-2 focus-within:ring-accent"
            : "h-14 border-b-[3px] border-ink focus-within:border-accent",
        )}
      >
        <label
          className={look === "box" ? "sr-only" : "w-12 shrink-0 text-[17px] text-ink-2 sm:w-14"}
          htmlFor={`${listId}-input`}
        >
          {label}
        </label>
        <input
          ref={input}
          id={`${listId}-input`}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeId}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
          className={cx(
            "h-full min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-ink-3 focus-visible:outline-none",
            // 16px or more on phones, or iOS zooms the page in on focus.
            look === "box" ? "px-3 text-base md:text-[15px]" : "text-ellipsis font-display text-[21px] font-semibold max-[22.5rem]:text-lg",
          )}
          placeholder={loading ? "Loading stations…" : placeholder}
          disabled={loading}
          value={text}
          onFocus={(e) => {
            setQuery(selected?.name ?? "");
            setActive(0);
            requestAnimationFrame(() => e.target.select());
          }}
          onBlur={close}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
        />
        {selected && !open && (
          <button
            type="button"
            className="mr-1 grid size-9 shrink-0 place-items-center rounded-lg text-ink-3 pointer-coarse:size-11 hover:bg-surface-3 hover:text-ink"
            aria-label={`Clear “${label}”`}
            onClick={() => onChange(null)}
          >
            <X className="size-4" strokeWidth={2.25} />
          </button>
        )}
      </div>

      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          className="absolute inset-x-0 top-full z-30 mt-2 max-h-[min(22rem,55dvh)] overflow-y-auto overscroll-contain rounded-xl bg-surface py-1.5 shadow-float"
          // Keep focus in the input so a tap on an option doesn't blur-close the list first.
          onMouseDown={(e) => e.preventDefault()}
        >
          {options.length === 0 && (
            <li className="px-4 py-3 text-sm text-ink-2">No station matches “{query}”.</li>
          )}
          {options.map((option, i) => (
            <li
              key={option.kind === "station" ? option.station.id : "locate"}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              className={cx(
                "flex min-h-11 cursor-pointer items-center gap-3 px-4 py-2",
                i === active && "bg-surface-2",
              )}
              onMouseEnter={() => setActive(i)}
              onClick={() => void choose(option)}
            >
              {option.kind === "locate" ? (
                <>
                  {locating ? (
                    <LoaderCircle className="size-4 shrink-0 animate-spin text-accent" />
                  ) : (
                    <LocateFixed className="size-4 shrink-0 text-accent" strokeWidth={2.25} />
                  )}
                  <span className="text-[15px] font-medium text-accent">Nearest station to me</span>
                </>
              ) : (
                <StationOption station={option.station} linesById={linesById} />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function StationOption({ station, linesById }: { station: Station; linesById: Map<string, Line> }) {
  const lines = linesOf(station, linesById);
  return (
    <>
      <span className="min-w-0 flex-1 truncate text-[15px] text-ink">
        {station.name}
        {station.area && !station.name.includes(station.area) && (
          <span className="ml-2 text-[13px] text-ink-2">{station.area}</span>
        )}
      </span>
      <span className="flex shrink-0 gap-1">
        {lines.map((line) => (
          <LineBadge key={line.id} line={line} />
        ))}
      </span>
    </>
  );
}
