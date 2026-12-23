import type { Metadata } from "next";
import Link from "next/link";

import { CityRow } from "@/components/CityRow";
import { Signage } from "@/components/Signage";
import { citySummaries } from "@/lib/metro/cities";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <Signage>
      <header className="bg-band text-on-band">
        <div className="flex h-16 items-center px-5 sm:px-8 lg:h-[4.5rem] lg:px-[max(3.5rem,calc(50vw-44rem))]">
          {/* `/` answers with a redirect, so it isn't a page to load in the background. */}
          <Link href="/" prefetch={false} className="flex h-11 items-center font-display text-[26px] leading-none font-bold tracking-[-0.01em] focus-visible:outline-on-band">
            Isorail
          </Link>
        </div>
      </header>
      <main className="flex-1 px-5 pt-9 pb-14 sm:px-8 lg:px-[max(3.5rem,calc(50vw-44rem))] lg:pt-12">
        <h1 className="font-display text-[clamp(2rem,1.7rem+1.4vw,3rem)] leading-[1.05] font-bold tracking-[-0.015em] text-balance">
          There’s no page here
        </h1>
        <p className="mt-3 max-w-[34rem] text-[17px] leading-[1.55] text-ink-2">
          The address may be mistyped, or name a city Isorail doesn’t cover yet. These are the ones it does.
        </p>
        <ul className="mt-6 max-w-[64rem] gap-x-10 sm:columns-2 lg:columns-3">
          {citySummaries().map((city) => (
            <li key={city.id} className="break-inside-avoid border-b border-hairline">
              <Link href={`/${city.id}`} className="flex min-h-16 items-center gap-4 px-2 py-3 transition-colors hover:bg-surface-2">
                <CityRow city={city} />
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </Signage>
  );
}
