import { Footprints, TrainFront } from "lucide-react";

import type { Guide } from "@/app/[city]/map/_lib/nav/guide";
import { cx } from "@/lib/cx";

interface RiderMarkerProps extends Pick<Guide, "onFoot" | "sure"> {
  /** Stands above its origin on a point, where the 3D view already draws the rider's train. */
  raised?: boolean;
}

/** Where the rider is on a trip under way, centred on its origin. The halo means it is their own location. */
export function RiderMarker({ onFoot, sure, raised }: RiderMarkerProps) {
  const Icon = onFoot ? Footprints : TrainFront;
  return (
    <span
      aria-hidden="true"
      className={cx(
        "pointer-events-none absolute grid size-9 -translate-x-1/2 place-items-center",
        raised ? "-translate-y-[calc(100%+0.875rem)]" : "-translate-y-1/2",
      )}
    >
      {raised ? (
        <span className="absolute -bottom-1 size-3.5 rotate-45 rounded-[3px] bg-surface shadow-float" />
      ) : (
        <span
          className={cx(
            "absolute -inset-2.5 rounded-full bg-accent/20 transition-opacity duration-300 ease-out",
            !sure && "opacity-0",
          )}
        />
      )}
      <span className="relative grid size-9 place-items-center rounded-full border-[3px] border-surface bg-accent text-accent-ink shadow-float">
        <Icon className="size-4" strokeWidth={2.25} />
      </span>
    </span>
  );
}
