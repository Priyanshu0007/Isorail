import Link from "next/link";

import { LineBadge } from "@/components/LineBadge";
import { cx } from "@/lib/cx";
import { plural } from "@/lib/format";
import type { Line, Station } from "@/lib/metro/types";

interface LineStripsProps {
  cityId: string;
  lines: Line[];
  stations: Station[];
}

/** Every line drawn end to end with a dot per station; each opens on the map. */
export function LineStrips({ cityId, lines, stations }: LineStripsProps) {
  const nameOf = new Map(stations.map((s) => [s.id, s.name]));
  const mains = lines.filter((l, i) => lines.findIndex((m) => m.code === l.code) === i);

  return (
    <section id="lines" aria-labelledby="lines-title" className="scroll-mt-4">
      <div className="px-5 py-16 sm:px-8 lg:px-[max(3.5rem,calc(50vw-44rem))] lg:py-24">
        <h2
          id="lines-title"
          className="font-display text-[2rem] leading-[1.08] font-bold tracking-[-0.015em] text-balance lg:text-[2.75rem]"
        >
          {plural(mains.length, "line")}, {plural(stations.length, "station")}
        </h2>
        <p className="mt-3 max-w-[36rem] text-[17px] leading-[1.55] text-ink-2">
          Each dot is a station. {mains.length > 1 ? "Pick a line" : "Open the line"} to see it on the city map with every
          stop named.
        </p>

        <ul className={cx("mt-8 grid gap-x-16 lg:mt-12", mains.length > 1 && "lg:grid-cols-2")}>
          {mains.map((line) => {
            const extras = lines.filter((l) => l.code === line.code && l.id !== line.id);
            const count = new Set([line, ...extras].flatMap((l) => l.stationIds)).size;
            const first = nameOf.get(line.stationIds[0]!);
            const last = nameOf.get(line.stationIds.at(-1)!);
            return (
              <li key={line.id}>
                <Link
                  href={`/${cityId}/map?line=${line.id}`}
                  className="group block border-t border-hairline py-5 transition-colors hover:border-ink"
                >
                  <span className="flex items-center gap-3">
                    <LineBadge line={line} />
                    <span aria-hidden="true" className="font-display text-[21px] leading-none font-semibold">
                      {line.name}
                    </span>
                    <span className="ml-auto shrink-0 text-[15px] text-ink-2 tabular-nums">{count} stations</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="mt-4 flex h-2.5 items-center justify-between rounded-full px-[3px] transition-transform duration-200 ease-out group-hover:scale-y-140"
                    style={{ backgroundColor: line.color }}
                  >
                    {line.stationIds.map((id) => (
                      <span
                        key={id}
                        className="size-1 rounded-full bg-surface transition-transform duration-200 ease-out group-hover:scale-y-[0.72]"
                      />
                    ))}
                  </span>
                  <span className="mt-2.5 flex justify-between gap-6 text-[15px] leading-snug text-ink-2">
                    <span className="max-w-[45%]">{first}</span>
                    <span className="sr-only"> to </span>
                    <span className="max-w-[45%] text-right">{last}</span>
                  </span>
                  {line.loopsBackTo && (
                    <span className="mt-1 block text-[15px] text-ink-2">
                      Ends in a one-way loop back to {nameOf.get(line.loopsBackTo)}
                    </span>
                  )}
                  {extras.map((extra) => (
                    <span key={extra.id} className="mt-1 block text-[15px] text-ink-2">
                      Also {nameOf.get(extra.stationIds[0]!)} to {nameOf.get(extra.stationIds.at(-1)!)}
                    </span>
                  ))}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
