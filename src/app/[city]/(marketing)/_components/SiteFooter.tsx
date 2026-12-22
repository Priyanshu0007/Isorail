import Link from "next/link";

import type { CitySummary } from "@/lib/metro/types";

interface SiteFooterProps {
  cityId: string;
  stationCount: number;
  /** Where the city's data comes from. */
  sources: string;
  /** The other cities Isorail covers. */
  others: CitySummary[];
}

export function SiteFooter({ cityId, stationCount, sources, others }: SiteFooterProps) {
  return (
    <footer className="bg-band text-on-band">
      <div className="flex flex-col gap-10 px-5 pt-14 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:px-8 lg:flex-row lg:items-end lg:justify-between lg:px-[max(3.5rem,calc(50vw-44rem))]">
        <div>
          <p className="font-display text-[2rem] leading-tight font-bold tracking-[-0.01em] text-balance lg:text-[2.5rem]">
            All {stationCount} stations, on the real city map
          </p>
          <Link
            href={`/${cityId}/map`}
            className="mt-5 flex h-13 items-center justify-center rounded-md bg-surface px-6 text-[17px] font-semibold text-ink transition-[background-color,scale] hover:bg-accent-soft active:scale-[0.98] focus-visible:outline-on-band sm:inline-flex"
          >
            Open the map
          </Link>
        </div>
        <div className="max-w-[26rem]">
          {others.length > 0 && (
            <nav aria-label="Other cities" className="mb-4">
              <ul className="flex flex-wrap gap-x-6">
                {others.map((city) => (
                  <li key={city.id}>
                    <Link
                      href={`/${city.id}`}
                      className="flex h-11 items-center text-[17px] font-medium underline decoration-on-band-2/60 underline-offset-[6px] hover:decoration-on-band focus-visible:outline-on-band"
                    >
                      {city.metro}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <p className="text-[15px] leading-relaxed text-on-band-2">
            Isorail is independent and is not run by any metro operator. {sources}
          </p>
        </div>
      </div>
    </footer>
  );
}
