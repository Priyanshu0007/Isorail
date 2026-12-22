import type { Metadata } from "next";
import { Suspense } from "react";

import { cityOf, toCity } from "@/app/[city]/_lib/city-of";
import { citySummaries } from "@/lib/metro/cities";
import { hasChanges } from "@/lib/metro/journey-parts";

import { JourneyPlanner } from "./_components/JourneyPlanner";

export async function generateMetadata({ params }: PageProps<"/[city]/map">): Promise<Metadata> {
  const { metro } = await cityOf(params);
  return {
    title: `${metro} map`,
    description: `Every ${metro} line and station on the city map, with routes, travel time and fare.`,
  };
}

export default function MapPage({ params }: PageProps<"/[city]/map">) {
  return (
    <Suspense fallback={<main className="h-dvh w-full bg-bg" aria-busy="true" />}>
      <CityPlanner params={params} />
    </Suspense>
  );
}

async function CityPlanner({ params }: Pick<PageProps<"/[city]/map">, "params">) {
  const city = await cityOf(params);
  return (
    <JourneyPlanner key={city.id} city={toCity(city)} cities={citySummaries()} changes={hasChanges(city.map)} />
  );
}
