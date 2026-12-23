import "server-only";

import { segmentKey } from "./network";
import type { JourneyWalk, NetworkMap, RouteMode, Segment } from "./types";

/** Walking between platforms plus waiting for the next train, seconds. */
export const INTERCHANGE_S = 240;
/** Waiting for the next train after walking to another station, seconds. */
const WALK_WAIT_S = 180;
/** Extra search cost per interchange in `least-interchanges` mode; not reported as time. */
const LEAST_INTERCHANGES_PENALTY = 100_000;

export class RouteError extends Error {
  constructor(
    message: string,
    readonly code: "unknown-station" | "no-route",
  ) {
    super(message);
    this.name = "RouteError";
  }
}

export interface PlannedLeg {
  lineId: string;
  stationIds: string[];
  distanceM: number;
  durationS: number;
  /** Name of the terminus in the direction of travel. */
  towards: string;
  /** The same train as the leg before. */
  staysOn: boolean;
}

export interface PlannedRoute {
  legs: PlannedLeg[];
  walks: JourneyWalk[];
  interchanges: number;
  distanceM: number;
  /** Riding, changing and walking. */
  durationS: number;
}

/** A graph node is a station on a specific line, so changing lines has a cost. */
type NodeId = string;
const nodeId = (stationId: string, lineId: string): NodeId => `${stationId}@${lineId}`;
const parseNode = (id: NodeId) => {
  const at = id.lastIndexOf("@");
  return { stationId: id.slice(0, at), lineId: id.slice(at + 1) };
};

interface Edge {
  to: NodeId;
  cost: number;
}

/**
 * Shortest path between two stations: Dijkstra over station-on-line nodes.
 * Riding a segment costs its duration; changing line costs INTERCHANGE_S, or a walk and a wait
 * where the lines meet at two stations. Staying on a through train costs nothing in the answer,
 * but isn't looked for: where a network offers another way, the search may pick that instead.
 */
export function findRoute(
  map: NetworkMap,
  fromStationId: string,
  toStationId: string,
  mode: RouteMode = "fastest",
): PlannedRoute {
  const stationsById = new Map(map.stations.map((s) => [s.id, s]));
  const from = stationsById.get(fromStationId);
  const to = stationsById.get(toStationId);
  if (!from) throw new RouteError(`Unknown station "${fromStationId}"`, "unknown-station");
  if (!to) throw new RouteError(`Unknown station "${toStationId}"`, "unknown-station");
  if (from.id === to.id) return { legs: [], walks: [], interchanges: 0, distanceM: 0, durationS: 0 };

  const graph = buildGraph(map, mode === "least-interchanges" ? LEAST_INTERCHANGES_PENALTY : 0);

  const dist = new Map<NodeId, number>();
  const prev = new Map<NodeId, NodeId>();
  const heap = new MinHeap<NodeId>();
  for (const p of from.platforms) {
    const id = nodeId(from.id, p.lineId);
    dist.set(id, 0);
    heap.push(id, 0);
  }

  let end: NodeId | undefined;
  while (heap.size > 0) {
    const { value: current, priority } = heap.pop()!;
    if (priority > (dist.get(current) ?? Infinity)) continue;
    if (parseNode(current).stationId === to.id) {
      end = current;
      break;
    }
    for (const edge of graph.get(current) ?? []) {
      const next = priority + edge.cost;
      if (next < (dist.get(edge.to) ?? Infinity)) {
        dist.set(edge.to, next);
        prev.set(edge.to, current);
        heap.push(edge.to, next);
      }
    }
  }
  if (!end) throw new RouteError(`${from.name} and ${to.name} are on lines that don’t connect.`, "no-route");

  const path: NodeId[] = [end];
  while (prev.has(path[0]!)) path.unshift(prev.get(path[0]!)!);
  return buildRoute(map, path.map(parseNode));
}

function buildGraph(map: NetworkMap, changePenalty: number): Map<NodeId, Edge[]> {
  const graph = new Map<NodeId, Edge[]>();
  const addEdge = (a: NodeId, b: NodeId, cost: number) => {
    let edges = graph.get(a);
    if (!edges) graph.set(a, (edges = []));
    edges.push({ to: b, cost });
  };

  for (const s of map.segments) {
    const a = nodeId(s.fromStationId, s.lineId);
    const b = nodeId(s.toStationId, s.lineId);
    addEdge(a, b, s.durationS);
    if (!s.oneWay) addEdge(b, a, s.durationS);
  }
  const stationsById = new Map(map.stations.map((s) => [s.id, s]));
  for (const walk of map.walks) {
    for (const p of stationsById.get(walk.fromStationId)!.platforms) {
      for (const q of stationsById.get(walk.toStationId)!.platforms) {
        const [a, b] = [nodeId(walk.fromStationId, p.lineId), nodeId(walk.toStationId, q.lineId)];
        const cost = walk.durationS + WALK_WAIT_S + changePenalty;
        addEdge(a, b, cost);
        addEdge(b, a, cost);
      }
    }
  }
  for (const station of map.stations) {
    for (const p of station.platforms) {
      for (const q of station.platforms) {
        if (p.lineId !== q.lineId)
          addEdge(nodeId(station.id, p.lineId), nodeId(station.id, q.lineId), INTERCHANGE_S + changePenalty);
      }
    }
  }
  return graph;
}

function buildRoute(map: NetworkMap, path: { stationId: string; lineId: string }[]): PlannedRoute {
  const segmentsByKey = new Map<string, Segment>(map.segments.map((s) => [s.id, s]));
  const linesById = new Map(map.lines.map((l) => [l.id, l]));
  const nameOf = (id: string) => map.stations.find((s) => s.id === id)?.name ?? id;

  // Consecutive nodes on the same line form one leg; a line change at a station ends it.
  const runs: { lineId: string; stationIds: string[] }[] = [];
  for (const node of path) {
    const last = runs.at(-1);
    if (last && last.lineId === node.lineId) last.stationIds.push(node.stationId);
    else runs.push({ lineId: node.lineId, stationIds: [node.stationId] });
  }

  const legs: PlannedLeg[] = runs
    .filter((run) => run.stationIds.length >= 2)
    .map((run) => {
      let distanceM = 0;
      let durationS = 0;
      for (let i = 0; i < run.stationIds.length - 1; i++) {
        const seg = segmentsByKey.get(
          segmentKey(run.lineId, run.stationIds[i]!, run.stationIds[i + 1]!),
        )!;
        distanceM += seg.distanceM;
        durationS += seg.durationS;
      }
      const line = linesById.get(run.lineId)!;
      // A train that comes back round a loop is on its way to the line's first station, so any
      // step back along the order means that direction.
      const order = run.stationIds.map((id) => line.stationIds.indexOf(id));
      const forward = order.every((at, i) => i === 0 || at > order[i - 1]!);
      const terminus = forward ? line.stationIds.at(-1)! : line.stationIds[0]!;
      return { ...run, distanceM, durationS, towards: nameOf(terminus), staysOn: false };
    });
  for (const [i, leg] of legs.entries()) {
    const before = legs[i - 1];
    if (!before) continue;
    const [join, next] = leg.stationIds;
    leg.staysOn =
      before.stationIds.at(-1) === join &&
      map.through.some(([a, at, b]) => {
        const last = before.stationIds.at(-2);
        return at === join && ((a === last && b === next) || (b === last && a === next));
      });
  }

  // Lines only change at one station, so where two runs don't meet the rider walked. The stretch of
  // a run before a first walk or after a last one is a single station, not a train.
  const walks = runs.slice(1).flatMap((run, i): JourneyWalk[] => {
    const [fromStationId, toStationId] = [runs[i]!.stationIds.at(-1)!, run.stationIds[0]!];
    if (fromStationId === toStationId) return [];
    const link = map.walks.find((w) =>
      [w.fromStationId, w.toStationId].every((id) => id === fromStationId || id === toStationId),
    )!;
    const between = legs.some((l) => l.stationIds.at(-1) === fromStationId) && legs.some((l) => l.stationIds[0] === toStationId);
    return [{ ...link, fromStationId, toStationId, waitS: between ? WALK_WAIT_S : 0 }];
  });

  const interchanges = Math.max(0, legs.filter((l) => !l.staysOn).length - 1);
  const onFoot = walks.filter((w) => w.waitS > 0).length;
  return {
    legs,
    walks,
    interchanges,
    distanceM: [...legs, ...walks].reduce((sum, part) => sum + part.distanceM, 0),
    durationS:
      legs.reduce((sum, l) => sum + l.durationS, 0) +
      walks.reduce((sum, w) => sum + w.durationS + w.waitS, 0) +
      (interchanges - onFoot) * INTERCHANGE_S,
  };
}

class MinHeap<T> {
  private items: { value: T; priority: number }[] = [];

  get size() {
    return this.items.length;
  }

  push(value: T, priority: number) {
    const items = this.items;
    items.push({ value, priority });
    let i = items.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (items[parent]!.priority <= items[i]!.priority) break;
      [items[parent], items[i]] = [items[i]!, items[parent]!];
      i = parent;
    }
  }

  pop() {
    const items = this.items;
    const top = items[0];
    const last = items.pop();
    if (items.length > 0 && last) {
      items[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let min = i;
        if (l < items.length && items[l]!.priority < items[min]!.priority) min = l;
        if (r < items.length && items[r]!.priority < items[min]!.priority) min = r;
        if (min === i) break;
        [items[min], items[i]] = [items[i]!, items[min]!];
        i = min;
      }
    }
    return top;
  }
}
