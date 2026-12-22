import { plural } from "@/lib/format";
import type { CitySummary } from "@/lib/metro/types";

/** A city in a list: its line colours, its name and the size of its metro. */
export function CityRow({ city }: { city: CitySummary }) {
  return (
    <>
      <span aria-hidden="true" className="flex size-7 shrink-0 flex-col overflow-hidden rounded-md">
        {city.colors.map((color) => (
          <span key={color} className="flex-1" style={{ backgroundColor: color }} />
        ))}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] leading-5 font-semibold text-ink">{city.name}</span>
        <span className="block text-[13px] leading-[1.125rem] text-ink-2 tabular-nums">
          {plural(city.lineCount, "line")}, {plural(city.stationCount, "station")}
        </span>
      </span>
    </>
  );
}
