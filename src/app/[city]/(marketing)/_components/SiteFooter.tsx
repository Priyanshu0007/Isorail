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
      <div className="px-5 pt-14 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:px-8 lg:px-[max(3.5rem,calc(50vw-44rem))]">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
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
          <p className="max-w-[26rem] text-[15px] leading-relaxed text-on-band-2">
            Isorail is independent and is not run by any metro operator. {sources}
          </p>
        </div>
        {others.length > 0 && (
          <nav aria-labelledby="other-cities" className="mt-12 border-t border-on-band/25 pt-6">
            <h2 id="other-cities" className="text-[17px] font-semibold">
              Isorail in other cities
            </h2>
            <ul className="mt-2 columns-2 gap-x-6 sm:columns-3 lg:columns-6">
              {others.map((city) => (
                <li key={city.id} className="break-inside-avoid">
                  <Link
                    href={`/${city.id}`}
                    className="inline-flex h-11 items-center text-[17px] underline decoration-on-band-2/60 underline-offset-[6px] hover:decoration-on-band focus-visible:outline-on-band"
                  >
                    {city.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </footer>
  );
}
