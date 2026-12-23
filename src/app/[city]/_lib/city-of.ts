import "server-only";

import { notFound } from "next/navigation";

import { getCity, type CityData } from "@/lib/metro/cities";
import type { City } from "@/lib/metro/types";

/**
 * The city a page's address names. An unknown one shows the "not found" page.
 * Call it inside `<Suspense>`, so the page's frame can show before the city is known.
 */
export async function cityOf(params: Promise<{ city: string }>): Promise<CityData> {
  return getCity((await params).city) ?? notFound();
}

/** Just what identifies a city, for client components. */
export const toCity = ({ id, name, metro, center }: CityData): City => ({ id, name, metro, center });
