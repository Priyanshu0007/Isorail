import type { Journey, JourneyLeg, JourneyWalk, Station, WalkLink } from "./types";

export type JourneyPart = ({ kind: "ride" } & JourneyLeg) | ({ kind: "walk"; stationIds: string[] } & JourneyWalk);

/** The trip's trains and walks in travel order. */
export function journeyParts({ legs, walks }: Pick<Journey, "legs" | "walks">): JourneyPart[] {
  const walkPart = (w: JourneyWalk): JourneyPart => ({ kind: "walk", stationIds: [w.fromStationId, w.toStationId], ...w });
  const parts = legs.flatMap((leg): JourneyPart[] => [
    ...walks.filter((w) => w.toStationId === leg.stationIds[0]).map(walkPart),
    { kind: "ride", ...leg },
  ]);
  // A walk that no train follows ends the trip.
  const last = walks.filter((w) => !legs.some((l) => l.stationIds[0] === w.toStationId));
  return [...parts, ...last.map(walkPart)];
}

/** Whether any trip on the network can need a change of trains. */
export const hasChanges = ({ stations, walks }: { stations: Station[]; walks: WalkLink[] }) =>
  walks.length > 0 || stations.some((s) => s.platforms.length > 1);

/** Every station the trip passes, and those where the rider gets on, off or changes. */
export function journeyStations(journey: Pick<Journey, "legs" | "walks">): { all: Set<string>; nodes: Set<string> } {
  const parts = journeyParts(journey);
  return {
    all: new Set(parts.flatMap((p) => p.stationIds)),
    nodes: new Set(parts.flatMap((p) => [p.stationIds[0]!, p.stationIds.at(-1)!])),
  };
}

/** Where a rider can walk to from a station, whichever way round the link is stored. */
export const walksFrom = (walks: WalkLink[], stationId: string): WalkLink[] =>
  walks.flatMap((w) => {
    if (w.fromStationId === stationId) return [w];
    return w.toStationId === stationId ? [{ ...w, fromStationId: w.toStationId, toStationId: w.fromStationId }] : [];
  });

/** The time each change at one station takes, walks and their waits left out. */
export function changeSeconds({ durationS, legs, walks }: Pick<Journey, "durationS" | "legs" | "walks">): number {
  const changes = legs.filter((l) => !l.staysOn).length - 1 - walks.filter((w) => w.waitS > 0).length;
  const spent = [...legs.map((l) => l.durationS), ...walks.map((w) => w.durationS + w.waitS)];
  return changes > 0 ? Math.max(60, (durationS - spent.reduce((sum, s) => sum + s, 0)) / changes) : 0;
}

/** The same for two answers that take the same trains between the same stations. */
export const routeKey = (journey: Pick<Journey, "legs" | "walks">) =>
  journeyParts(journey)
    .map((p) => `${p.kind === "ride" ? p.lineId : "walk"}:${p.stationIds[0]}:${p.stationIds.at(-1)}`)
    .join("|");
