// Every city Isorail covers. To add one, give it a folder next to this file and add it to `CITIES`;
// AGENTS.md has the steps.
import "server-only";

import { buildNetworkMap } from "../network";
import type { CitySummary, Diagram, NetworkMap } from "../types";
import { agra } from "./agra";
import { checkCity } from "./check";
import type { CityDefinition } from "./define";
import { delhi } from "./delhi";
import { jaipur } from "./jaipur";
import { sketchDiagram } from "./sketch-diagram";

/** In the order the city switcher lists them. The first is where new visitors land. */
const CITIES: CityDefinition[] = [delhi, jaipur, agra];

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

export const citySummaries = (): CitySummary[] =>
  CITIES.map(({ id }) => {
    const { name, metro, center, map } = getCity(id)!;
    return {
      id, name, metro, center,
      lineCount: new Set(map.lines.map((l) => l.code)).size,
      stationCount: map.stations.length,
      colors: [...new Set(map.lines.map((l) => l.color))],
    };
  });
