"use client";

import { LocateFixed, Maximize, Minus, Navigation, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";

import type { Guide } from "@/app/[city]/map/_lib/nav/guide";
import { cx } from "@/lib/cx";

interface MapControlsProps {
  onZoom: (step: 1 | -1) => void;
  onShowAll: () => void;
  onLocate: () => Promise<void>;
  /** On a trip under way, the first two buttons are for the rider and their trip. */
  guide: Guide | null;
  /** Buttons only one view has, shown above the rest. */
  children?: ReactNode;
}

/** Map buttons, bottom right; on phones they ride above the sheet and pinch replaces zoom. */
export function MapControls({ onZoom, onShowAll, onLocate, guide, children }: MapControlsProps) {
  const [locating, setLocating] = useState(false);
  return (
    <div className="absolute right-3 bottom-[calc(var(--sheet-h,0px)+2.75rem)] flex flex-col gap-2 md:bottom-11">
      {children && <Group>{children}</Group>}
      <Group>
        {guide ? (
          <ControlButton label="Follow me on the map" pressed={guide.following} onClick={() => guide.onFollow(true)}>
            <Navigation className={cx("size-5", guide.following && "fill-current")} />
          </ControlButton>
        ) : (
          <ControlButton
            label="Find the station nearest to me"
            busy={locating}
            onClick={async () => {
              setLocating(true);
              await onLocate();
              setLocating(false);
            }}
          >
            <LocateFixed className={cx("size-5", locating && "animate-pulse text-accent")} />
          </ControlButton>
        )}
        <ControlButton
          label={guide ? "Show the whole trip" : "Show the whole network"}
          onClick={() => {
            guide?.onFollow(false);
            onShowAll();
          }}
        >
          <Maximize className="size-[1.125rem]" />
        </ControlButton>
      </Group>
      <Group className="max-md:hidden">
        <ControlButton label="Zoom in" onClick={() => onZoom(1)}>
          <Plus className="size-5" />
        </ControlButton>
        <ControlButton label="Zoom out" onClick={() => onZoom(-1)}>
          <Minus className="size-5" />
        </ControlButton>
      </Group>
    </div>
  );
}

function Group({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx("flex flex-col divide-y divide-hairline rounded-xl bg-surface shadow-float", className)}>
      {children}
    </div>
  );
}

interface ControlButtonProps {
  label: string;
  busy?: boolean;
  /** Set on buttons that switch something on and off. */
  pressed?: boolean;
  onClick: () => void;
  children: ReactNode;
}

export function ControlButton({ label, busy, pressed, onClick, children }: ControlButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-busy={busy}
      aria-pressed={pressed}
      disabled={busy}
      onClick={onClick}
      className={cx(
        "grid size-11 place-items-center transition-colors first:rounded-t-xl last:rounded-b-xl md:size-10",
        pressed ? "bg-accent-soft text-accent" : "text-ink-2 hover:bg-surface-2 hover:text-ink active:bg-surface-3",
      )}
    >
      {children}
    </button>
  );
}
