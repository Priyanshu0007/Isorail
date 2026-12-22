import type { Pose } from "./orbit-camera";

interface Spot {
  x: number;
  z: number;
}

/**
 * The spot on the floor the rider is looking into: where they zoomed in, or the middle of the view.
 * Dragging draws it towards the middle by as far as they drag, so it never jumps.
 */
export class ZoomSpot {
  /** Null for the middle of the view. */
  #at: Spot | null = null;
  #seen: Pose | null = null;

  zoomedAt(spot: Spot) {
    this.#at = spot;
  }

  toMiddle() {
    this.#at = null;
  }

  /** Where it is now that the camera has this pose. */
  follow(pose: Pose): Spot {
    const before = this.#seen;
    this.#seen = pose;
    if (!this.#at) return pose;
    // Zooming moves the middle too, but there the rider has just said where to look.
    const dragged = before && before.k === pose.k ? Math.hypot(pose.x - before.x, pose.z - before.z) : 0;
    const [dx, dz] = [pose.x - this.#at.x, pose.z - this.#at.z];
    const away = Math.hypot(dx, dz);
    if (away <= dragged) this.#at = { x: pose.x, z: pose.z };
    else if (dragged > 0) this.#at = { x: this.#at.x + (dx * dragged) / away, z: this.#at.z + (dz * dragged) / away };
    return this.#at;
  }
}
