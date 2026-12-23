import Link from "next/link";

import { CitySwitcher } from "@/components/CitySwitcher";
import type { CitySummary } from "@/lib/metro/types";

export function SiteHeader({ cityId, cities }: { cityId: string; cities: CitySummary[] }) {
  return (
    // Above the page, so the list of cities opens over it.
    <header className="relative z-20 bg-band text-on-band">
      <div className="flex h-16 items-center justify-between gap-1 px-5 max-[22.5rem]:px-4 sm:gap-4 sm:px-8 lg:h-[4.5rem] lg:px-[max(3.5rem,calc(50vw-44rem))]">
        <div className="flex min-w-0 items-center sm:gap-3">
          <Link
            href={`/${cityId}`}
            className="flex h-11 shrink-0 items-center rounded-sm font-display text-[26px] leading-none font-bold tracking-[-0.01em] focus-visible:outline-on-band"
          >
            Isorail
          </Link>
          <CitySwitcher cities={cities} cityId={cityId} to="home" look="band" />
        </div>
        <nav aria-label="Main" className="flex shrink-0 items-center gap-2 sm:gap-6">
          <a
            href="#lines"
            className="hidden h-11 items-center px-2 text-[17px] underline-offset-[6px] hover:underline focus-visible:outline-on-band sm:flex"
          >
            Metro lines
          </a>
          <Link
            href={`/${cityId}/map`}
            className="flex h-11 items-center rounded-md bg-surface px-4 text-base font-semibold whitespace-nowrap text-ink transition-[background-color,scale] hover:bg-accent-soft active:scale-[0.97] focus-visible:outline-on-band max-sm:px-3 max-sm:text-[15px]"
          >
            <span>
              Open <span className="max-sm:hidden">the </span>map
            </span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
