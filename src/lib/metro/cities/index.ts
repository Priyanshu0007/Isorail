// Every city Isorail covers. To add one, give it a folder next to this file and add it to `CITIES`;
// AGENTS.md has the steps.
import "server-only";

import { buildNetworkMap } from "../network";
import type { CitySummary, Diagram, NetworkMap } from "../types";
import { agra } from "./agra";
import { ahmedabad } from "./ahmedabad";
import { bengaluru } from "./bengaluru";
import { bhopal } from "./bhopal";
import { checkCity } from "./check";
import { chennai } from "./chennai";
import type { CityDefinition } from "./define";
import { delhi } from "./delhi";
import { hyderabad } from "./hyderabad";
import { indore } from "./indore";
import { jaipur } from "./jaipur";
import { kanpur } from "./kanpur";
import { kochi } from "./kochi";
import { kolkata } from "./kolkata";
import { lucknow } from "./lucknow";
import { meerut } from "./meerut";
import { mumbai } from "./mumbai";
import { nagpur } from "./nagpur";
import { naviMumbai } from "./navi-mumbai";
import { patna } from "./patna";
import { pune } from "./pune";
import { sketchDiagram } from "./sketch-diagram";

/** The first is where new visitors land. Lists of cities go by name. */
const CITIES: CityDefinition[] = [
  delhi, mumbai, bengaluru, hyderabad, chennai, kolkata, ahmedabad, pune, nagpur,
  kochi, jaipur, lucknow, kanpur, agra, meerut, indore, bhopal, patna, naviMumbai,
];

/** A city with its network built and its data checked. */
export interface CityData extends CityDefinition {
  map: NetworkMap;
  diagram: Diagram;
}

const built = new Map<string, CityData>();

/** The city by that id, built once per server process. Throws if its data is incomplete. */
export function getCity(id: string): CityData | undefined {
  const known = built.get(id);
  if (known) return known;
  const definition = CITIES.find((c) => c.id === id);
  if (!definition) return undefined;
  const map = buildNetworkMap(definition.network, definition.operators[0]!.id);
  const city = { ...definition, map, diagram: definition.diagram ?? sketchDiagram(map) };
  checkCity(city);
  built.set(id, city);
  return city;
}

export const DEFAULT_CITY_ID = CITIES[0]!.id;

export const isCityId = (id: string) => CITIES.some((c) => c.id === id);

/** For `generateStaticParams`: every `[city]` route is prerendered once per city. */
export const cityParams = () => CITIES.map(({ id }) => ({ city: id }));

/** By name, so a rider can find theirs in a long list. */
export const citySummaries = (): CitySummary[] =>
  CITIES.toSorted((a, b) => a.name.localeCompare(b.name, "en")).map(({ id }) => {
    const { name, metro, center, icon, map } = getCity(id)!;
    return {
      id, name, metro, center, icon,
      lineCount: new Set(map.lines.map((l) => l.code)).size,
      stationCount: map.stations.length,
    };
  });
