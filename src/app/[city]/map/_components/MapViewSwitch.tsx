"use client";

import { Box, Map as MapIcon, Waypoints } from "lucide-react";

import type { WebGpuSupport } from "@/app/[city]/map/_lib/use-webgpu";
import { cx } from "@/lib/cx";

export const MAP_VIEWS = ["street", "diagram", "3d"] as const;
export type MapView = (typeof MAP_VIEWS)[number];

const OPTIONS = {
  street: { label: "Street map", icon: MapIcon },
  diagram: { label: "Diagram", icon: Waypoints },
  "3d": { label: "3D", icon: Box },
};

interface MapViewSwitchProps {
  view: MapView;
  webGpu: WebGpuSupport;
  onChange: (view: MapView) => void;
  /** The 3D view was asked for in a browser that can't draw it. */
  onUnavailable: () => void;
}

/** The city map, the line diagram or its 3D model. Top right; above the sheet on phones, in reach of a thumb. */
export function MapViewSwitch({ view, webGpu, onChange, onUnavailable }: MapViewSwitchProps) {
  return (
    <div
      role="group"
      aria-label="Map view"
      className="absolute bottom-[calc(var(--sheet-h,0px)+2.75rem)] left-3 flex rounded-xl bg-surface p-1 shadow-float md:top-4 md:right-3 md:bottom-auto md:left-auto"
    >
      {MAP_VIEWS.map((value) => {
        const { label, icon: Icon } = OPTIONS[value];
        const active = value === view;
        // It stays focusable when it is off, so everyone can find out why.
        const off = value === "3d" && webGpu !== "yes";
        return (
          <button
            key={value}
            type="button"
            aria-pressed={active}
            aria-disabled={off}
            title={off && webGpu === "no" ? "3D needs a browser with WebGPU" : undefined}
            onClick={() => (off ? webGpu === "no" && onUnavailable() : onChange(value))}
            className={cx(
              // The extra hit area fills the switch's own padding, up to 44px on touch.
              "relative flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium whitespace-nowrap transition-[background-color,color,scale] duration-150 ease-out after:absolute after:-inset-y-1 after:inset-x-0 max-[359px]:px-2 md:h-8",
              off
                ? "cursor-not-allowed text-ink-3 opacity-60"
                : active
                  ? "bg-accent-soft text-accent active:scale-[0.96]"
                  : "text-ink-2 hover:bg-surface-2 hover:text-ink active:scale-[0.96]",
            )}
          >
            <Icon aria-hidden="true" className="size-4 max-[359px]:hidden" strokeWidth={2} />
            {label}
          </button>
        );
      })}
    </div>
  );
}
