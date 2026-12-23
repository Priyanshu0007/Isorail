import { plural } from "@/lib/format";
import type { CitySummary } from "@/lib/metro/types";

/** A city in a list: a landmark it is known by, its name and the size of its metro. */
export function CityRow({ city }: { city: CitySummary }) {
  return (
    <>
      <CityIcon icon={city.icon} />
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] leading-5 font-semibold text-ink">{city.name}</span>
        <span className="block text-[13px] leading-[1.125rem] text-ink-2 tabular-nums">
          {plural(city.lineCount, "line")}, {plural(city.stationCount, "station")}
        </span>
      </span>
    </>
  );
}

function CityIcon({ icon }: { icon: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 32"
      className="size-8 shrink-0 text-ink"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={icon} />
    </svg>
  );
}
