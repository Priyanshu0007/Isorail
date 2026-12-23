import type { Metadata } from "next";
import { cacheLife } from "next/cache";

import { cityOf, toCity } from "@/app/[city]/_lib/city-of";
import { citySummaries, getCity } from "@/lib/metro/cities";
import { hasChanges } from "@/lib/metro/journey-parts";
import { planJourney } from "@/lib/metro/service";

import { HowItWorks } from "./_components/HowItWorks";
import { LineStrips } from "./_components/LineStrips";
import { SiteFooter } from "./_components/SiteFooter";
import { TripFinder } from "./_components/TripFinder";

export async function generateMetadata({ params }: PageProps<"/[city]">): Promise<Metadata> {
  const { metro } = await cityOf(params);
  return {
    title: { absolute: `Isorail · ${metro} journey planner` },
    description: `Plan a ${metro} trip on the map: route, travel time and fare between any two stations.`,
  };
}

/** Planned from the bundled network, so the page never waits on a live planner; the browser asks for that answer. */
async function getExampleTrip(cityId: string) {
  "use cache";
  cacheLife("hours");
  const city = getCity(cityId)!;
  const { from, to } = city.landing.example;
  return planJourney(city, from, to, "fastest", { live: false });
}

export default async function CityHome({ params }: PageProps<"/[city]">) {
  const city = await cityOf(params);
  const { metro, map, diagram, landing, operators } = city;
  const { lines, stations, walks } = map;
  const changes = hasChanges(map);
  return (
    <>
      <main className="flex-1">
        <TripFinder
          key={city.id}
          city={toCity(city)}
          lines={lines}
          stations={stations}
          walks={walks}
          diagram={diagram}
          example={await getExampleTrip(city.id)}
        >
          <h1 className="font-display text-[clamp(2.5rem,1.9rem+2.6vw,4.25rem)] leading-[1.02] font-bold tracking-[-0.02em] text-balance">
            Find your way across the {metro}
          </h1>
          <p className="mt-4 max-w-[34rem] text-[17px] leading-[1.55] text-pretty text-ink-2 lg:text-lg">
            Isorail is a journey planner for the {metro}. Pick two stations to see which train to take,
            {changes && " where to change,"} how long it takes and what it costs.
          </p>
        </TripFinder>
        <HowItWorks
          typed={landing.search.typed}
          found={stations.find((s) => s.id === landing.search.finds)!}
          operator={operators[0]!.id}
          fares={landing.fares}
          changes={changes}
        />
        <LineStrips cityId={city.id} lines={lines} stations={stations} />
      </main>
      <SiteFooter
        cityId={city.id}
        stationCount={stations.length}
        sources={landing.sources}
        others={citySummaries().filter((c) => c.id !== city.id)}
      />
    </>
  );
}
