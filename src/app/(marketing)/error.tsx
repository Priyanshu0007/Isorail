"use client";

import Link from "next/link";

import { SiteHeader } from "./_components/SiteHeader";

export default function LandingError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <>
      <SiteHeader />
      <main role="alert" className="flex-1 px-5 pt-9 pb-14 sm:px-8 lg:pt-12 lg:pl-[max(3.5rem,calc(50vw-44rem))]">
        <h1 className="font-display text-[clamp(2rem,1.7rem+1.4vw,3rem)] leading-[1.05] font-bold">
          This page didn’t load
        </h1>
        <p className="mt-3 max-w-[34rem] text-[17px] text-ink-2">
          Try again, or plan your trip on the city map instead.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <button
            type="button"
            onClick={retry}
            className="h-12 rounded-md bg-ink px-5 text-base font-semibold text-surface hover:bg-accent"
          >
            Try again
          </button>
          <Link href="/map" className="py-3 text-base font-semibold underline underline-offset-4 hover:text-accent">
            Open the map
          </Link>
        </div>
      </main>
    </>
  );
}
