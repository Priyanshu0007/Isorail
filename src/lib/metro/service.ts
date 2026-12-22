// What the REST API serves: journeys and line status. Where a city has a live planner it is asked
// first; when it doesn't answer, journeys fall back to the bundled network.
import "server-only";

import type { CityData } from "./cities";
import type { LiveAnswer } from "./cities/define";
import { fareOf, unpricedLine, type Ride } from "./fare";
import { findRoute, INTERCHANGE_S, type PlannedLeg, type PlannedRoute } from "./routing";
import type { Estimate, Journey, JourneyLeg, NetworkStatus, RouteMode } from "./types";

const JOURNEY_TTL_MS = 10 * 60_000;
const STATUS_TTL_MS = 60_000;

function ttlCache<T>(ttlMs: number) {
  const entries = new Map<string, { expiresAt: number; value: T }>();
  return {
    get(key: string): T | undefined {
      const hit = entries.get(key);
      return hit && hit.expiresAt > Date.now() ? hit.value : undefined;
    },
    set(key: string, value: T) {
      entries.set(key, { expiresAt: Date.now() + ttlMs, value });
      if (entries.size > 500) entries.delete(entries.keys().next().value!);
    },
  };
}

const journeyCache = ttlCache<Journey>(JOURNEY_TTL_MS);
const statusCache = ttlCache<NetworkStatus>(STATUS_TTL_MS);

/** Stops ridden. Some planners also count the starting station, so every source uses this. */
const countStops = (legs: { stationIds: string[] }[]) =>
  legs.reduce((n, l) => n + l.stationIds.length - 1, 0);

/** A route's trains by who runs them, in travel order. */
function legsByOperator({ map }: CityData, route: PlannedRoute): Map<string, PlannedLeg[]> {
  const operatorOf = new Map(map.lines.map((l) => [l.id, l.operator]));
  const groups = new Map<string, PlannedLeg[]>();
  for (const leg of route.legs) {
    const operator = operatorOf.get(leg.lineId)!;
    groups.set(operator, [...(groups.get(operator) ?? []), leg]);
  }
  return groups;
}

const rideOn = (legs: PlannedLeg[]): Ride => ({
  lineIds: legs.map((l) => l.lineId),
  stations: countStops(legs),
  distanceM: legs.reduce((sum, l) => sum + l.distanceM, 0),
});

/**
 * A planned route as the API's answer, with one ticket per operator. `answer` is the live planner's
 * own answer for its operator's part.
 */
function toJourney(
  city: CityData,
  base: Pick<Journey, "fromStationId" | "toStationId" | "mode">,
  route: PlannedRoute,
  answer: LiveAnswer | null,
): Journey {
  const now = new Date();
  const groups = legsByOperator(city, route);
  const answered = answer ? city.live!.operator : null;
  const replaced = (answered && groups.get(answered)) || [];

  const legs = route.legs.flatMap((leg): JourneyLeg[] => {
    if (answer && leg === replaced[0]) return answer.legs;
    if (replaced.includes(leg)) return [];
    const { lineId, stationIds, durationS, towards } = leg;
    return [{ lineId, stationIds, durationS, towards, platform: null }];
  });

  const tickets: { operator: string; amount: number }[] = [];
  const estimates: Estimate[] = [];
  let unpricedLineId: string | null = null;
  for (const [id, part] of groups) {
    if (answer && id === answered) {
      tickets.push({ operator: id, amount: answer.fare });
      continue;
    }
    const { fares, published } = city.operators.find((o) => o.id === id)!;
    const ride = rideOn(part);
    const amount = fareOf(fares, ride, now);
    if (amount === null) unpricedLineId ??= unpricedLine(fares, ride) ?? null;
    else tickets.push({ operator: id, amount });
    if (!published) estimates.push({ operator: id, reason: city.live?.operator === id ? "no-answer" : "unconfirmed" });
  }
  const priced = tickets.length > 0 && unpricedLineId === null;
  const replacedS = replaced.reduce((sum, l) => sum + l.durationS, 0) + Math.max(0, replaced.length - 1) * INTERCHANGE_S;

  return {
    ...base,
    source: estimates.length > 0 ? "estimate" : "official",
    estimates,
    fare: priced
      ? { amount: tickets.reduce((sum, t) => sum + t.amount, 0), currency: "INR", estimated: estimates.length > 0, tickets }
      : null,
    unpricedLineId,
    durationS: answer ? route.durationS - replacedS + answer.durationS : route.durationS,
    distanceM: answer ? null : route.distanceM,
    stationCount: countStops(legs),
    interchanges: Math.max(0, legs.length - 1),
    legs,
    walks: route.walks,
    plannedAt: now.toISOString(),
  };
}

/**
 * Plans a journey between two of a city's stations. Throws `RouteError` for unknown
 * stations or an unreachable destination.
 */
export async function planJourney(
  city: CityData,
  fromStationId: string,
  toStationId: string,
  mode: RouteMode,
  { live = true }: { live?: boolean } = {},
): Promise<Journey> {
  const { map } = city;
  const base = { fromStationId, toStationId, mode };
  // Validates the stations and gives the fallback in one step.
  const route = findRoute(map, fromStationId, toStationId, mode);

  // A live planner only knows its own operator's lines: ask it for that stretch, if it is in one piece.
  const part = (live && city.live && legsByOperator(city, route).get(city.live.operator)) || [];
  const first = route.legs.indexOf(part[0]!);
  const whole = part.length > 0 && part.every((leg, i) => route.legs[first + i] === leg);
  if (!whole) return toJourney(city, base, route, null);

  const key = `${city.id}:${fromStationId}:${toStationId}:${mode}`;
  const cached = journeyCache.get(key);
  if (cached) return cached;

  const stationOf = (id: string) => map.stations.find((s) => s.id === id)!;
  const answer = await city.live!.route(map, stationOf(part[0]!.stationIds[0]!), stationOf(part.at(-1)!.stationIds.at(-1)!), mode);
  const journey = toJourney(city, base, route, answer);
  if (answer) journeyCache.set(key, journey);
  return journey;
}

/** Live service status per line, or `available: false` when the city has none or it can't be reached. */
export async function getNetworkStatus({ id, live }: CityData): Promise<NetworkStatus> {
  const cached = statusCache.get(id);
  if (cached) return cached;

  const lines = live ? await live.status() : null;
  const checkedAt = new Date().toISOString();
  if (!live || !lines) return { available: false, operator: null, lines: [], checkedAt };

  const status: NetworkStatus = { available: true, operator: live.operator, lines, checkedAt };
  statusCache.set(id, status);
  return status;
}
