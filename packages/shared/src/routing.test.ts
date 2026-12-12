import { describe, expect, it } from 'vitest';

import { buildNetworkMap } from './network';
import { findRoute, RouteError } from './routing';
import type { NetworkSourceInput } from './schemas';

/**
 * A ─ B ─ C ─ D   (line "slow": A..D, long hops)
 *     │       │
 *     X ───── D   (line "fast": B, X, D)
 *
 * fastest A→D: slow to B, change, fast to D.
 * least-interchanges A→D: stay on slow.
 */
const at = (id: string, lat: number, lng: number, ...lines: string[]) => ({
  id,
  name: id,
  location: { lat, lng },
  platforms: lines.map((lineId) => ({ lineId, level: 'at-grade' as const, elevationM: 0 })),
});

const source: NetworkSourceInput = {
  network: {
    id: 'test',
    name: 'Test',
    operator: 'Test',
    city: 'Test',
    country: 'IN',
    timezone: 'UTC',
    center: { lat: 0, lng: 0 },
  },
  lines: [
    { id: 'slow', code: 'S', name: 'Slow', color: '#000000', stationIds: ['a', 'b', 'c', 'd'] },
    { id: 'fast', code: 'F', name: 'Fast', color: '#ffffff', stationIds: ['b', 'x', 'd'] },
    { id: 'island', code: 'I', name: 'Island', color: '#ff0000', stationIds: ['p', 'q'] },
  ],
  stations: [
    at('a', 0, 0, 'slow'),
    at('b', 0, 0.01, 'slow', 'fast'),
    // a long detour north makes the slow line much longer between b and d
    at('c', 0.2, 0.02, 'slow'),
    at('x', 0, 0.02, 'fast'),
    at('d', 0, 0.03, 'slow', 'fast'),
    at('p', 1, 1, 'island'),
    at('q', 1, 1.01, 'island'),
  ],
};

describe('findRoute', () => {
  const map = buildNetworkMap(source);

  it('takes the faster line with one interchange', () => {
    const route = findRoute(map, 'a', 'd', 'fastest');
    expect(route.legs.map((l) => l.lineId)).toEqual(['slow', 'fast']);
    expect(route.legs[1]!.stationIds).toEqual(['b', 'x', 'd']);
    expect(route.interchanges).toBe(1);
  });

  it('avoids interchanges when asked', () => {
    const route = findRoute(map, 'a', 'd', 'least-interchanges');
    expect(route.legs.map((l) => l.lineId)).toEqual(['slow']);
    expect(route.legs[0]!.stationIds).toEqual(['a', 'b', 'c', 'd']);
  });

  it('returns an empty route for the same station', () => {
    expect(findRoute(map, 'b', 'b').legs).toEqual([]);
  });

  it('rejects unknown stations and disconnected networks', () => {
    expect(() => findRoute(map, 'a', 'nope')).toThrow(RouteError);
    expect(() => findRoute(map, 'a', 'p')).toThrow(/No route/);
  });
});

describe('buildNetworkMap', () => {
  it('reports broken references', () => {
    const broken: NetworkSourceInput = JSON.parse(JSON.stringify(source));
    broken.lines[0]!.stationIds.push('ghost');
    expect(() => buildNetworkMap(broken)).toThrow(/unknown station ghost/);
  });
});
