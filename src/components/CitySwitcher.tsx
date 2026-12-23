"use client";

import { Check, ChevronDown } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

import { rememberCity } from "@/lib/city-cookie";
import { cx } from "@/lib/cx";
import type { CitySummary } from "@/lib/metro/types";

import { CityRow } from "./CityRow";

interface CitySwitcherProps {
  cities: CitySummary[];
  cityId: string;
  /** `home` leads to each city's home page; `map` to its planner, with a way back to this city's home page. */
  to: "home" | "map";
  /** `band` sits on the landing page's blue band; `sheet` in the planner's search card. */
  look: "band" | "sheet";
}

/** Names the city on screen and leads to the others. */
export function CitySwitcher({ cities, cityId, to, look }: CitySwitcherProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const menuId = useId();
  const current = cities.find((c) => c.id === cityId)!;

  useEffect(() => {
    if (!open) return;
    // Where the list scrolls, it opens on the city on screen.
    const list = listRef.current!;
    const row = list.querySelector<HTMLElement>("[aria-current]")!;
    list.scrollTop += row.getBoundingClientRect().top - list.getBoundingClientRect().top - (list.clientHeight - row.offsetHeight) / 2;

    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    // Captured, because the maps keep their own pointer events to themselves.
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={rootRef}
      // On a phone the list spans the bar the button is in, so it never runs off the screen.
      className="min-w-0 sm:relative"
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen(!open)}
        className={cx(
          "relative flex max-w-full items-center gap-1 transition-[background-color,scale] duration-150 ease-out active:scale-[0.97]",
          look === "band"
            ? "h-11 rounded-md px-2.5 focus-visible:outline-on-band text-[17px] font-medium hover:bg-on-band/12 aria-expanded:bg-on-band/12"
            : // The extra hit area makes it 44px tall.
              "h-8 rounded-lg px-2 text-[15px] font-medium text-ink after:absolute after:-inset-y-1.5 after:inset-x-0 hover:bg-surface-2 aria-expanded:bg-surface-2",
        )}
      >
        <span className="truncate">{current.name}</span>
        <span className="sr-only">, change city</span>
        <ChevronDown
          aria-hidden="true"
          className={cx("size-4 shrink-0 transition-transform duration-150 ease-out", open && "rotate-180")}
          strokeWidth={2.25}
        />
      </button>

      <div
        id={menuId}
        hidden={!open}
        className={cx(
          "absolute top-[calc(100%+0.5rem)] z-30 origin-top-left rounded-2xl bg-surface p-1.5 text-ink shadow-float transition-[opacity,scale] duration-150 ease-out sm:left-0 sm:w-[33rem] starting:scale-[0.97] starting:opacity-0 motion-reduce:transition-none",
          look === "band" ? "max-sm:inset-x-3" : "max-sm:inset-x-0",
        )}
      >
        {/* Read down the columns, like an index. */}
        <ul
          ref={listRef}
          aria-label="Cities"
          className="max-h-[64dvh] overflow-y-auto overscroll-contain sm:max-h-[calc(100dvh-9.5rem)] sm:columns-2 sm:gap-1.5"
        >
          {cities.map((city) => (
            <li key={city.id} className="break-inside-avoid">
              <Link
                href={to === "map" ? `/${city.id}/map` : `/${city.id}`}
                aria-current={city.id === cityId ? "true" : undefined}
                onClick={() => {
                  rememberCity(city.id);
                  setOpen(false);
                }}
                className="flex min-h-13 items-center gap-3 rounded-[10px] px-2.5 py-1.5 transition-colors hover:bg-surface-2 aria-[current]:bg-accent-soft"
              >
                <CityRow city={city} />
                {city.id === cityId && (
                  <Check aria-hidden="true" className="size-5 shrink-0 text-accent" strokeWidth={2.25} />
                )}
              </Link>
            </li>
          ))}
        </ul>
        {to === "map" && (
          <Link
            href={`/${cityId}`}
            className="mt-1.5 flex min-h-11 items-center border-t border-hairline px-2.5 pt-1.5 text-[14px] font-medium text-accent underline-offset-4 hover:underline"
          >
            About Isorail for {current.name}
          </Link>
        )}
      </div>
    </div>
  );
}
