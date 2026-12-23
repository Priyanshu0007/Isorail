"use client";

import { useCallback, useEffect, useState } from "react";

import { cx } from "@/lib/cx";

const FADE_MS = 220;
/** A view that takes longer than this is shown as it is: better half loaded than no answer to a tap. */
const PATIENCE_MS = 3000;

interface Layer {
  className: string;
  inert: boolean;
}

/**
 * Switches between full-screen views without a gap: the old one stays until the new one has drawn,
 * then one fades over the other. `floor` is the view at the bottom, which the others cover: going
 * back to it, the old view fades out instead.
 */
export function useViewFade<View extends string>(view: View, floor: View) {
  /** The view that is fully there. None until a page that opens on another view has drawn it. */
  const [settled, setSettled] = useState<View | null>(view === floor ? floor : null);
  const [floorDrawn, setFloorDrawn] = useState(false);
  const [drawn, setDrawn] = useState<View | null>(null);
  const [target, setTarget] = useState(view);
  if (target !== view) {
    setTarget(view);
    setDrawn(null);
  }
  const waiting = settled !== view;
  const fading = waiting && (drawn === view || (view === floor && floorDrawn));

  useEffect(() => {
    if (!waiting) return;
    const t = fading ? setTimeout(() => setSettled(view), FADE_MS) : setTimeout(() => setDrawn(view), PATIENCE_MS);
    return () => clearTimeout(t);
  }, [waiting, fading, view]);

  /** For a view to call once it has something to show. */
  const onDrawn = useCallback(
    (which: View) => (which === floor ? setFloorDrawn(true) : setDrawn(which)),
    [floor],
  );

  /** How to show a view now, or null when it isn't needed. The floor only needs to know if it is inert. */
  const layer = (which: View): Layer | null => {
    if (which !== view && which !== settled) return null;
    const visible = which === view ? !waiting || fading : !(fading && view === floor);
    return {
      className: cx(
        "absolute inset-0 transition-opacity duration-[220ms] ease-out motion-reduce:transition-none",
        which === view ? "z-20" : "z-10",
        !visible && "opacity-0",
      ),
      // The old view keeps working until the new one can be seen.
      inert: which === view ? waiting && !fading : fading,
    };
  };
  return { layer, onDrawn };
}
