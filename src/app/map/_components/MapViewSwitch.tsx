"use client";

import { Map as MapIcon, Waypoints } from "lucide-react";

import { cx } from "@/lib/cx";

export const MAP_VIEWS = ["street", "diagram"] as const;
export type MapView = (typeof MAP_VIEWS)[number];

const OPTIONS = {
  street: { label: "Street map", icon: MapIcon },
  diagram: { label: "Diagram", icon: Waypoints },
};

/** The city map or the line diagram. Top right; above the sheet on phones, in reach of a thumb. */
export function MapViewSwitch({ view, onChange }: { view: MapView; onChange: (view: MapView) => void }) {
  return (
    <div
      role="group"
      aria-label="Map view"
      className="absolute bottom-[calc(var(--sheet-h,0px)+2.75rem)] left-3 flex rounded-xl bg-surface p-1 shadow-float md:top-4 md:right-3 md:bottom-auto md:left-auto"
    >
      {MAP_VIEWS.map((value) => {
        const { label, icon: Icon } = OPTIONS[value];
        const active = value === view;
        return (
          <button
            key={value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(value)}
            className={cx(
              // The extra hit area fills the switch's own padding, up to 44px on touch.
              "relative flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium whitespace-nowrap transition-[background-color,color,scale] duration-150 ease-out after:absolute after:-inset-y-1 after:inset-x-0 active:scale-[0.96] md:h-8",
              active ? "bg-accent-soft text-accent" : "text-ink-2 hover:bg-surface-2 hover:text-ink",
            )}
          >
            <Icon aria-hidden="true" className="size-4" strokeWidth={2} />
            {label}
          </button>
        );
      })}
    </div>
  );
}
