import { inkOn } from "@/app/_lib/format";
import type { Line } from "@/lib/metro/types";

/** A line's code on its own colour. The full name goes to assistive tech. */
export function LineBadge({ line }: { line: Pick<Line, "code" | "color" | "name"> }) {
  return (
    <span
      className="inline-flex h-5 min-w-7 shrink-0 items-center justify-center rounded-md px-1.5 text-[11px] font-semibold tracking-wide"
      style={{ backgroundColor: line.color, color: inkOn(line.color) }}
      title={line.name}
    >
      <span aria-hidden="true">{line.code}</span>
      <span className="sr-only">{line.name}</span>
    </span>
  );
}
