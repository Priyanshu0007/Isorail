"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";

import type { Area } from "@/lib/metro/types";

/** Where the drawing sits: a point p in its own units is at `p * k + [x, y]` pixels. */
export interface Camera {
  x: number;
  y: number;
  k: number;
}

export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

type Px = { x: number; y: number };

interface PanZoomOptions {
  /** The drawing's extent. The middle of the view can't be dragged far outside it. */
  bounds: Area;
  minK: number;
  maxK: number;
  /** A press that didn't turn into a drag. */
  onTap: (at: Px, pointerType: string) => void;
  /** A mouse moving with nothing pressed, or null once it leaves or a gesture starts. */
  onHover: (at: Px | null) => void;
  /** The rider took hold of the drawing: dragged, pinched, scrolled or pressed a key. */
  onGrab: () => void;
}

/** A press has to travel this far to count as a drag. */
const DRAG_PX = 4;
const KEY_PAN_PX = 100;

const clamp = (min: number, v: number, max: number) => Math.min(max, Math.max(min, v));
const easeOut = (t: number) => 1 - (1 - t) ** 4;
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Drag, pinch, wheel and keyboard control of a drawing, like the street map's. Every move can be
 * interrupted by the next one: a new gesture stops whatever the camera was doing.
 */
export function usePanZoom(ref: RefObject<HTMLElement | null>, options: PanZoomOptions) {
  const [camera, setCamera] = useState<Camera | null>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const cameraRef = useRef<Camera | null>(null);
  const frameRef = useRef(0);
  const movingRef = useRef(false);
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });

  const show = useCallback((next: Camera) => {
    cameraRef.current = next;
    setCamera(next);
  }, []);

  /** How far the camera has to shift to bring the middle of the view back over the drawing. */
  const strayed = useCallback(
    ({ x, y, k }: Camera): Px => {
      const box = ref.current;
      if (!box) return { x: 0, y: 0 };
      const { x1, x2, y1, y2 } = optionsRef.current.bounds;
      const [cx, cy] = [(box.clientWidth / 2 - x) / k, (box.clientHeight / 2 - y) / k];
      return { x: (cx - clamp(x1, cx, x2)) * k, y: (cy - clamp(y1, cy, y2)) * k };
    },
    [ref],
  );

  const stop = useCallback(() => {
    movingRef.current = false;
    cancelAnimationFrame(frameRef.current);
  }, []);
  /** Whether the camera is on its way somewhere. */
  const isMoving = useCallback(() => movingRef.current, []);

  const moveTo = useCallback(
    (target: Camera, ms: number) => {
      stop();
      const from = cameraRef.current;
      const box = ref.current;
      if (!from || !box || ms === 0 || still()) return show(target);
      // Travel by what is at the middle of the view, so a zoom stays on its subject.
      const [w, h] = [box.clientWidth / 2, box.clientHeight / 2];
      const middle = (c: Camera): Px => ({ x: (w - c.x) / c.k, y: (h - c.y) / c.k });
      const [a, b] = [middle(from), middle(target)];
      const startedAt = performance.now();
      const step = (now: number) => {
        const t = clamp(0, (now - startedAt) / ms, 1);
        if (t === 1) {
          movingRef.current = false;
          return show(target);
        }
        const e = easeOut(t);
        const k = from.k * (target.k / from.k) ** e;
        show({ k, x: w - (a.x + (b.x - a.x) * e) * k, y: h - (a.y + (b.y - a.y) * e) * k });
        frameRef.current = requestAnimationFrame(step);
      };
      movingRef.current = true;
      frameRef.current = requestAnimationFrame(step);
    },
    [ref, show, stop],
  );

  /** The camera after zooming by `factor` around a point that stays put. */
  const zoomed = useCallback((from: Camera, factor: number, at: Px): Camera => {
    const { minK, maxK } = optionsRef.current;
    const k = clamp(minK, from.k * factor, maxK);
    return { k, x: at.x - ((at.x - from.x) * k) / from.k, y: at.y - ((at.y - from.y) * k) / from.k };
  }, []);

  const zoomBy = useCallback(
    (factor: number, ms = 220) => {
      const [from, box] = [cameraRef.current, ref.current];
      if (!from || !box) return;
      moveTo(zoomed(from, factor, { x: box.clientWidth / 2, y: box.clientHeight / 2 }), ms);
    },
    [moveTo, ref, zoomed],
  );

  /** Fits an area into the part of the view the insets leave free. */
  const frame = useCallback(
    (area: Area, insets: Insets, limit: number, ms = 500) => {
      const box = ref.current;
      if (!box) return;
      const { minK, maxK } = optionsRef.current;
      const [w, h] = [box.clientWidth - insets.left - insets.right, box.clientHeight - insets.top - insets.bottom];
      const fit = Math.min(w / Math.max(area.x2 - area.x1, 0.01), h / Math.max(area.y2 - area.y1, 0.01));
      const k = clamp(minK, Math.min(fit, limit), maxK);
      moveTo(
        {
          k,
          x: insets.left + w / 2 - ((area.x1 + area.x2) / 2) * k,
          y: insets.top + h / 2 - ((area.y1 + area.y2) / 2) * k,
        },
        ms,
      );
    },
    [moveTo, ref],
  );

  // Keep the same place in the middle when the window changes size.
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    let last: { width: number; height: number } | null = null;
    const measure = () => {
      const next = { width: box.clientWidth, height: box.clientHeight };
      const c = cameraRef.current;
      if (last && c) show({ ...c, x: c.x + (next.width - last.width) / 2, y: c.y + (next.height - last.height) / 2 });
      last = next;
      setSize(next);
    };
    measure();
    const observer = new ResizeObserver(() => {
      if (last?.width !== box.clientWidth || last.height !== box.clientHeight) measure();
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, [ref, show]);

  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const down = new Map<number, Px>();
    let pressedAt: Px | null = null;
    let dragging = false;
    let trail: (Px & { t: number })[] = [];

    const at = (e: MouseEvent): Px => {
      const r = box.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const spread = () => {
      const [a, b] = [...down.values()] as [Px, Px];
      return { gap: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
    };
    const settle = (from: Camera, ms: number) => {
      const off = strayed(from);
      if (off.x !== 0 || off.y !== 0 || from !== cameraRef.current) {
        moveTo({ ...from, x: from.x + off.x, y: from.y + off.y }, ms);
      }
    };

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || down.size === 2) return;
      stop();
      down.set(e.pointerId, at(e));
      if (down.size === 1) {
        pressedAt = at(e);
        dragging = false;
      } else {
        dragging = true;
        optionsRef.current.onHover(null);
        optionsRef.current.onGrab();
      }
      trail = [];
    };

    const onMove = (e: PointerEvent) => {
      const p = at(e);
      const before = down.get(e.pointerId);
      if (!before) {
        if (e.pointerType === "mouse" && down.size === 0) optionsRef.current.onHover(p);
        return;
      }
      const c = cameraRef.current;
      if (!c) return;
      if (down.size === 2) {
        const was = spread();
        down.set(e.pointerId, p);
        const now = spread();
        const next = zoomed(c, now.gap / was.gap, was.mid);
        show({ ...next, x: next.x + now.mid.x - was.mid.x, y: next.y + now.mid.y - was.mid.y });
        return;
      }
      if (!dragging) {
        if (!pressedAt || Math.hypot(p.x - pressedAt.x, p.y - pressedAt.y) < DRAG_PX) return;
        dragging = true;
        box.setPointerCapture(e.pointerId);
        optionsRef.current.onHover(null);
        optionsRef.current.onGrab();
      }
      down.set(e.pointerId, p);
      trail = [...trail.filter((q) => e.timeStamp - q.t < 80), { ...p, t: e.timeStamp }];
      // Past the edge the drawing follows more and more reluctantly.
      const off = strayed(c);
      const give = (d: number, past: number) => (d * past < 0 ? d / (1 + Math.abs(past) / 60) : d);
      show({ ...c, x: c.x + give(p.x - before.x, off.x), y: c.y + give(p.y - before.y, off.y) });
    };

    const onUp = (e: PointerEvent) => {
      if (!down.delete(e.pointerId)) return;
      const c = cameraRef.current;
      if (down.size > 0) {
        trail = [];
        return;
      }
      if (!dragging) {
        if (e.type === "pointerup") optionsRef.current.onTap(at(e), e.pointerType);
        return;
      }
      if (!c) return;
      // Let go while moving, and it glides to a stop.
      const recent = trail.filter((q) => e.timeStamp - q.t < 80);
      const [first, last] = [recent[0], recent.at(-1)];
      const ms = first && last ? last.t - first.t : 0;
      const glide = 160;
      const [vx, vy] = ms > 10 ? [(last!.x - first!.x) / ms, (last!.y - first!.y) / ms] : [0, 0];
      if (Math.hypot(vx, vy) > 0.15 && !still()) settle({ ...c, x: c.x + vx * glide, y: c.y + vy * glide }, 600);
      else settle(c, 250);
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const c = cameraRef.current;
      if (!c) return;
      stop();
      optionsRef.current.onHover(null);
      optionsRef.current.onGrab();
      const delta = clamp(-120, e.deltaMode === 1 ? e.deltaY * 20 : e.deltaY, 120);
      // A trackpad pinch arrives as a wheel with ctrl held, in much smaller steps.
      const next = zoomed(c, Math.exp(-delta * (e.ctrlKey ? 0.01 : 0.0025)), at(e));
      const off = strayed(next);
      show({ ...next, x: next.x + off.x, y: next.y + off.y });
    };

    const onKey = (e: KeyboardEvent) => {
      const c = cameraRef.current;
      if (!c || e.target !== box || e.metaKey || e.ctrlKey || e.altKey) return;
      const pan = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (pan) settle({ ...c, x: c.x + pan[0]! * KEY_PAN_PX, y: c.y + pan[1]! * KEY_PAN_PX }, 0);
      else if (e.key === "+" || e.key === "=") zoomBy(1.4, 0);
      else if (e.key === "-") zoomBy(1 / 1.4, 0);
      else return;
      optionsRef.current.onGrab();
      e.preventDefault();
    };
    const onLeave = () => optionsRef.current.onHover(null);

    box.addEventListener("pointerdown", onDown);
    box.addEventListener("pointermove", onMove);
    box.addEventListener("pointerup", onUp);
    box.addEventListener("pointercancel", onUp);
    box.addEventListener("pointerleave", onLeave);
    box.addEventListener("wheel", onWheel, { passive: false });
    box.addEventListener("keydown", onKey);
    return () => {
      stop();
      box.removeEventListener("pointerdown", onDown);
      box.removeEventListener("pointermove", onMove);
      box.removeEventListener("pointerup", onUp);
      box.removeEventListener("pointercancel", onUp);
      box.removeEventListener("pointerleave", onLeave);
      box.removeEventListener("wheel", onWheel);
      box.removeEventListener("keydown", onKey);
    };
  }, [ref, moveTo, show, stop, strayed, zoomBy, zoomed]);

  return useMemo(() => ({ camera, size, frame, zoomBy, isMoving }), [camera, size, frame, zoomBy, isMoving]);
}
