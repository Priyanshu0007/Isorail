import Link from "next/link";

interface SiteFooterProps {
  stationCount: number;
  /** ISO 8601 time DMRC's data was imported. */
  syncedAt: string | undefined;
}

export function SiteFooter({ stationCount, syncedAt }: SiteFooterProps) {
  const imported = syncedAt && new Date(syncedAt).toLocaleDateString("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" });
  return (
    <footer className="bg-band text-on-band">
      <div className="flex flex-col gap-8 px-5 pt-14 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:px-8 lg:flex-row lg:items-end lg:justify-between lg:px-[max(3.5rem,calc(50vw-44rem))]">
        <div>
          <p className="font-display text-[2rem] leading-tight font-bold tracking-[-0.01em] text-balance lg:text-[2.5rem]">
            All {stationCount} stations, on the real city map
          </p>
          <Link
            href="/map"
            className="mt-5 flex h-13 items-center justify-center rounded-md bg-surface px-6 text-[17px] font-semibold text-ink transition-[background-color,scale] hover:bg-accent-soft active:scale-[0.98] sm:inline-flex"
          >
            Open the map
          </Link>
        </div>
        <p className="max-w-[26rem] text-[15px] leading-relaxed text-on-band-2">
          Isorail is independent and is not run by the Delhi or Noida metro corporations. Station and line data come
          from DMRC{imported && `, imported on ${imported}`}. Aqua Line times and fares come from NMRC, and its station
          locations from OpenStreetMap contributors.
        </p>
      </div>
    </footer>
  );
}
