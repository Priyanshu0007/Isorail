import { distanceToTrack } from "@/app/[city]/map/_lib/diagram";
import type { Pt } from "@/lib/metro/schematic";

/** Closer than this, thick track overlaps even where lines only run side by side. */
const TOUCHING = 0.8;

const side = (a: Pt, b: Pt, p: Pt) => Math.sign((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));

function touch(a: Pt[], b: Pt[]): boolean {
  if (a.some((p) => distanceToTrack(p, b) < TOUCHING) || b.some((p) => distanceToTrack(p, a) < TOUCHING)) return true;
  // Long straight stretches can cross far from any of their points.
  return a.some((p, i) => {
    const q = a[i + 1];
    return q && b.some((r, j) => {
      const s = b[j + 1];
      return s && side(p, q, r) !== side(p, q, s) && side(r, s, p) !== side(r, s, q);
    });
  });
}

/** A height for each line, as low as it goes without two lines that touch sharing one. */
export function crossingOrder(lines: Pt[][]): number[] {
  const orders: number[] = [];
  for (const [i, line] of lines.entries()) {
    const taken = new Set(orders.filter((_, j) => touch(line, lines[j]!)));
    let order = 0;
    while (taken.has(order)) order++;
    orders[i] = order;
  }
  return orders;
}
