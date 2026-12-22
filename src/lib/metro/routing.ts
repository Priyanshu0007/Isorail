import "server-only";

import { segmentKey } from "./network";
import type { NetworkMap, RouteMode, Segment } from "./types";

/** Walking between platforms plus waiting for the next train, seconds. */
export const INTERCHANGE_S = 240;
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
}

export interface PlannedRoute {
  legs: PlannedLeg[];
  interchanges: number;
  distanceM: number;
  /** Riding time plus interchange time. */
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
 * Riding a segment costs its duration; changing line costs INTERCHANGE_S.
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
  if (from.id === to.id) return { legs: [], interchanges: 0, distanceM: 0, durationS: 0 };

  const interchangeCost =
    INTERCHANGE_S + (mode === "least-interchanges" ? LEAST_INTERCHANGES_PENALTY : 0);
  const graph = buildGraph(map, interchangeCost);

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
  if (!end) throw new RouteError(`No route from "${from.id}" to "${to.id}"`, "no-route");

  const path: NodeId[] = [end];
  while (prev.has(path[0]!)) path.unshift(prev.get(path[0]!)!);
  return buildRoute(map, path.map(parseNode));
}

function buildGraph(map: NetworkMap, interchangeCost: number): Map<NodeId, Edge[]> {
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
  for (const station of map.stations) {
    for (const p of station.platforms) {
      for (const q of station.platforms) {
        if (p.lineId !== q.lineId)
          addEdge(nodeId(station.id, p.lineId), nodeId(station.id, q.lineId), interchangeCost);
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
      return { ...run, distanceM, durationS, towards: nameOf(terminus) };
    });

  const interchanges = Math.max(0, legs.length - 1);
  return {
    legs,
    interchanges,
    distanceM: legs.reduce((sum, l) => sum + l.distanceM, 0),
    durationS: legs.reduce((sum, l) => sum + l.durationS, 0) + interchanges * INTERCHANGE_S,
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
