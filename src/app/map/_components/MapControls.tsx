"use client";

import { LocateFixed, Maximize, Minus, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";

import { cx } from "@/lib/cx";

interface MapControlsProps {
  onZoom: (step: 1 | -1) => void;
  onShowAll: () => void;
  onLocate: () => Promise<void>;
}

/** Map buttons, bottom right; on phones they ride above the sheet and pinch replaces zoom. */
export function MapControls({ onZoom, onShowAll, onLocate }: MapControlsProps) {
  const [locating, setLocating] = useState(false);
  return (
    <div className="absolute right-3 bottom-[calc(var(--sheet-h,0px)+2.75rem)] flex flex-col gap-2 md:bottom-11">
      <Group>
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
        <ControlButton label="Show the whole network" onClick={onShowAll}>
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
  onClick: () => void;
  children: ReactNode;
}

function ControlButton({ label, busy, onClick, children }: ControlButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-busy={busy}
      disabled={busy}
      onClick={onClick}
      className="grid size-11 place-items-center text-ink-2 transition-colors first:rounded-t-xl last:rounded-b-xl hover:bg-surface-2 hover:text-ink active:bg-surface-3 md:size-10"
    >
      {children}
    </button>
  );
}
