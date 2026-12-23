import "server-only";

import type { Fares, FareTable } from "../fare";
import { findRoute } from "../routing";
import { buildSchematic } from "../schematic";
import { searchStations } from "../search";
import type { CityData } from "./index";

/** Addresses next to the cities' own. */
const TAKEN = ["api", "gpu", "map", "vendor"];
/** The 3D view's shader reads a fixed number of river points. */
const MAX_WATER_POINTS = 8;

const risesToInfinity = (slabs: FareTable["everyday"]) =>
  slabs.at(-1)?.[0] === Infinity && slabs.every(([upTo], i) => i === 0 || upTo > slabs[i - 1]![0]);

function problemsInFares(operator: string, fares: Fares, map: CityData["map"]): string[] {
  const known = new Set(map.stations.map((s) => s.id));
  if (fares.by !== "chart") {
    const all = [fares.everyday, ...(fares.reduced ? [fares.reduced.slabs] : []), ...Object.values(fares.eachLine ?? {})];
    const strangers = (fares.exceptions ?? []).flatMap(([a, b]) => [a, b]).filter((id) => !known.has(id));
    return [
      ...(all.every(risesToInfinity) ? [] : [`${operator}'s fare slabs must rise and end at Infinity`]),
      ...strangers.map((id) => `${operator} has a fare for unknown station ${id}`),
    ];
  }
  const listed = Object.keys(fares.tens);
  const served = new Set(map.lines.filter((l) => l.operator === operator).flatMap((l) => l.stationIds));
  return [
    ...[...served].filter((id) => !listed.includes(id)).map((id) => `${operator}'s fare chart leaves out ${id}`),
    ...listed.filter((id) => !served.has(id)).map((id) => `${operator}'s fare chart has unknown station ${id}`),
    ...listed
      .filter((id, i) => fares.tens[id]!.length !== i || !/^\d*$/.test(fares.tens[id]!))
      .map((id) => `${operator}'s fare chart needs ${listed.indexOf(id)} digits for ${id}`),
  ];
}

/** Search results in view without scrolling. */
const SHOWN_RESULTS = 5;

/** What a message says when a call throws. */
function problemWith(call: () => unknown): string[] {
  try {
    call();
    return [];
  } catch (error) {
    return [(error as Error).message];
  }
}

/**
 * Finds what would only show up later as a broken page. The build prerenders every city, so an
 * incomplete one fails `pnpm build`. `buildNetworkMap` has checked the stations and lines already.
 */
export function checkCity(city: CityData) {
  const { id, icon, operators, map, network, diagram, landing, live } = city;
  const problems: string[] = [];

  if (!/^[a-z]+(-[a-z]+)*$/.test(id) || TAKEN.includes(id)) problems.push(`"${id}" can't be used in an address`);

  if (!/^M[\d\s,.\-a-z]+$/i.test(icon)) problems.push("the icon must be the d of an SVG path");

  const operatorIds = operators.map((o) => o.id);
  if (new Set(operatorIds).size !== operatorIds.length) problems.push("two operators share an id");
  if (live && !operatorIds.includes(live.operator)) problems.push(`the live source is for unknown operator ${live.operator}`);
  for (const line of map.lines) {
    if (!operatorIds.includes(line.operator)) problems.push(`line ${line.id} has unknown operator ${line.operator}`);
    if (!/^#[0-9a-f]{6}$/i.test(line.color)) problems.push(`line ${line.id} needs a #rrggbb colour, not ${line.color}`);
  }
  for (const { id: operator, fares, published } of operators) {
    problems.push(...problemsInFares(operator, fares, map));
    for (const line of map.lines.filter((l) => published === "all" && l.operator === operator)) {
      if (!network.runTimesS?.[line.id]) problems.push(`${operator} is published, but line ${line.id} has no run times`);
    }
  }

  problems.push(...problemWith(() => buildSchematic({ ...map, diagram })));
  const extra = Object.keys(diagram.lines).filter((lineId) => !map.lines.some((l) => l.id === lineId));
  if (extra.length > 0) problems.push(`the diagram draws unknown lines ${extra.join(", ")}`);
  if (diagram.water && (diagram.water.path.length < 2 || diagram.water.path.length > MAX_WATER_POINTS))
    problems.push(`the diagram's water needs 2 to ${MAX_WATER_POINTS} points`);

  const { example, search } = landing;
  problems.push(...problemWith(() => findRoute(map, example.from, example.to)));
  if (!searchStations(map.stations, search.typed, SHOWN_RESULTS).some((s) => s.id === search.finds))
    problems.push(`typing "${search.typed}" doesn't bring up ${search.finds}`);

  if (problems.length > 0) throw new Error(`${city.name}'s data has problems:\n- ${problems.join("\n- ")}`);
}
