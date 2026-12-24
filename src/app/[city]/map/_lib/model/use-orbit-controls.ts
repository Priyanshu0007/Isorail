"use client";

import { useEffect, useRef, type RefObject } from "react";

import { calm, type OrbitCamera, type Pose, type Px } from "./orbit-camera";

interface OrbitControls {
  /** A press that didn't turn into a drag. */
  onTap: (at: Px, pointerType: string) => void;
  /** A mouse moving with nothing pressed, or null once it leaves or a gesture starts. */
  onHover: (at: Px | null) => void;
  /** The model was turned or tilted by hand. */
  onTurn: () => void;
  /** The rider zoomed around a point of the view. */
  onZoom: (at: Px) => void;
  /** The rider took hold of the model: dragged, pinched, scrolled or pressed a key. */
  onGrab: () => void;
}

/** A press has to travel this far to count as a drag. */
const DRAG_PX = 4;
const KEY_PAN_PX = 100;
const KEY_TURN_DEG = 15;
const TURN_PER_PX = 0.32;
const TILT_PER_PX = 0.24;

/**
 * Moves the camera like the other maps: drag, wheel and pinch do the same here. Dragging with the
 * right button, or with Ctrl or Shift held, turns and tilts; so does twisting with two fingers.
 */
export function useOrbitControls(ref: RefObject<HTMLElement | null>, camera: OrbitCamera, controls: OrbitControls) {
  const latest = useRef(controls);
  useEffect(() => {
    latest.current = controls;
  });

  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const down = new Map<number, Px>();
    let pressedAt: Px | null = null;
    let dragging = false;
    let turning = false;
    let trail: (Px & { t: number })[] = [];

    const at = (e: MouseEvent): Px => {
      const r = box.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const turned = (from: Pose, dx: number, dy: number): Pose => ({
      ...from, yaw: from.yaw - dx * TURN_PER_PX, pitch: from.pitch + dy * TILT_PER_PX,
    });
    const fingers = () => {
      const [a, b] = [...down.values()] as [Px, Px];
      return {
        gap: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
        angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
        mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      };
    };

    const onDown = (e: PointerEvent) => {
      if ((e.button !== 0 && e.button !== 2) || down.size === 2) return;
      camera.stop();
      down.set(e.pointerId, at(e));
      trail = [];
      if (down.size === 1) {
        pressedAt = at(e);
        dragging = false;
        turning = e.button === 2 || e.ctrlKey || e.shiftKey;
      } else {
        dragging = true;
        latest.current.onHover(null);
        latest.current.onGrab();
      }
    };

    const onMove = (e: PointerEvent) => {
      const p = at(e);
      const before = down.get(e.pointerId);
      if (!before) {
        if (e.pointerType === "mouse" && down.size === 0) latest.current.onHover(p);
        return;
      }
      if (down.size === 2) {
        const was = fingers();
        down.set(e.pointerId, p);
        const now = fingers();
        const twist = ((now.angle - was.angle + 540) % 360) - 180;
        const next = camera.zoomed(camera.pose, now.gap / was.gap, was.mid);
        camera.set({ ...next, yaw: next.yaw + twist, pitch: next.pitch + (now.mid.y - was.mid.y) * TILT_PER_PX });
        latest.current.onZoom(now.mid);
        if (Math.abs(twist) > 0.5) latest.current.onTurn();
        return;
      }
      if (!dragging) {
        if (!pressedAt || Math.hypot(p.x - pressedAt.x, p.y - pressedAt.y) < DRAG_PX) return;
        dragging = true;
        box.setPointerCapture(e.pointerId);
        latest.current.onHover(null);
        latest.current.onGrab();
        if (turning) latest.current.onTurn();
      }
      down.set(e.pointerId, p);
      trail = [...trail.filter((q) => e.timeStamp - q.t < 80), { ...p, t: e.timeStamp }];
      const [dx, dy] = [p.x - before.x, p.y - before.y];
      if (turning) return camera.set(turned(camera.pose, dx, dy));
      // Past the edge the model follows more and more reluctantly.
      const past = camera.within(camera.pose);
      const strayed = Math.hypot(past.x - camera.pose.x, past.z - camera.pose.z) * camera.pose.k;
      const give = 1 / (1 + strayed / 60);
      camera.set(camera.dragged(camera.pose, dx * give, dy * give));
    };

    const onUp = (e: PointerEvent) => {
      if (!down.delete(e.pointerId)) return;
      if (down.size > 0) {
        // The finger that stays down goes on to move the model, not to turn it.
        trail = [];
        turning = false;
        return;
      }
      if (!dragging) {
        if (e.type === "pointerup" && e.button === 0) latest.current.onTap(at(e), e.pointerType);
        return;
      }
      // Let go while moving, and it glides to a stop.
      const recent = trail.filter((q) => e.timeStamp - q.t < 80);
      const [first, last] = [recent[0], recent.at(-1)];
      const ms = first && last ? last.t - first.t : 0;
      const [vx, vy] = ms > 10 ? [(last!.x - first!.x) / ms, (last!.y - first!.y) / ms] : [0, 0];
      const flung = Math.hypot(vx, vy) > 0.15 && !calm();
      const glide = 160;
      if (turning) {
        if (flung) camera.moveTo(turned(camera.pose, vx * glide, vy * glide), 700);
        return;
      }
      const target = camera.within(flung ? camera.dragged(camera.pose, vx * glide, vy * glide) : camera.pose);
      if (target.x !== camera.pose.x || target.z !== camera.pose.z) camera.moveTo(target, flung ? 600 : 250);
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camera.stop();
      latest.current.onHover(null);
      latest.current.onGrab();
      const delta = Math.min(120, Math.max(-120, e.deltaMode === 1 ? e.deltaY * 20 : e.deltaY));
      // A trackpad pinch arrives as a wheel with ctrl held, in much smaller steps.
      camera.set(camera.within(camera.zoomed(camera.pose, Math.exp(-delta * (e.ctrlKey ? 0.01 : 0.0025)), at(e))));
      latest.current.onZoom(at(e));
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.target !== box || e.metaKey || e.ctrlKey || e.altKey) return;
      const arrow = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      camera.stop();
      if (arrow && e.shiftKey) {
        const { yaw, pitch } = camera.pose;
        camera.set({ ...camera.pose, yaw: yaw + arrow[0]! * KEY_TURN_DEG, pitch: pitch + arrow[1]! * (KEY_TURN_DEG / 2) });
        latest.current.onTurn();
      } else if (arrow) {
        camera.set(camera.within(camera.dragged(camera.pose, arrow[0]! * KEY_PAN_PX, arrow[1]! * KEY_PAN_PX)));
      } else if (e.key === "+" || e.key === "=" || e.key === "-") {
        const { cx, cy } = camera.pose;
        camera.set(camera.zoomed(camera.pose, e.key === "-" ? 1 / 1.4 : 1.4, { x: cx, y: cy }));
        latest.current.onZoom({ x: cx, y: cy });
      } else return;
      latest.current.onGrab();
      e.preventDefault();
    };
    const onLeave = () => latest.current.onHover(null);
    // The right button turns the model, so its menu would only get in the way.
    const onMenu = (e: Event) => e.preventDefault();

    box.addEventListener("pointerdown", onDown);
    box.addEventListener("pointermove", onMove);
    box.addEventListener("pointerup", onUp);
    box.addEventListener("pointercancel", onUp);
    box.addEventListener("pointerleave", onLeave);
    box.addEventListener("wheel", onWheel, { passive: false });
    box.addEventListener("keydown", onKey);
    box.addEventListener("contextmenu", onMenu);
    return () => {
      box.removeEventListener("pointerdown", onDown);
      box.removeEventListener("pointermove", onMove);
      box.removeEventListener("pointerup", onUp);
      box.removeEventListener("pointercancel", onUp);
      box.removeEventListener("pointerleave", onLeave);
      box.removeEventListener("wheel", onWheel);
      box.removeEventListener("keydown", onKey);
      box.removeEventListener("contextmenu", onMenu);
    };
  }, [ref, camera]);
}
