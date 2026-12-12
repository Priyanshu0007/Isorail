import { buildNetworkMap, findRoute } from '@isorail/shared';
import { describe, expect, it } from 'vitest';

import { delhiDmrc, networkSources } from './index';

describe('network sources', () => {
  it.each(networkSources.map((s) => [s.network.id, s] as const))('%s is internally consistent', (_id, source) => {
    expect(() => buildNetworkMap(source)).not.toThrow();
  });

  it('have unique network ids', () => {
    const ids = networkSources.map((s) => s.network.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('Delhi routing', () => {
  const map = buildNetworkMap(delhiDmrc);

  it('stays on one line when possible', () => {
    const route = findRoute(map, 'new-delhi', 'hauz-khas');
    expect(route.legs.map((l) => l.lineId)).toEqual(['yellow']);
    expect(route.interchanges).toBe(0);
  });

  it('changes at Rajiv Chowk between Yellow and Blue', () => {
    const route = findRoute(map, 'chandni-chowk', 'karol-bagh');
    expect(route.legs.map((l) => l.lineId)).toEqual(['yellow', 'blue']);
    expect(route.legs[0]!.stationIds.at(-1)).toBe('rajiv-chowk');
  });

  it('reaches the Red Line through Kashmere Gate', () => {
    const route = findRoute(map, 'seelampur', 'hauz-khas');
    expect(route.legs[0]!.lineId).toBe('red');
    expect(route.legs[0]!.stationIds.at(-1)).toBe('kashmere-gate');
  });

  it('reports durations that add up', () => {
    const route = findRoute(map, 'pratap-nagar', 'yamuna-bank');
    const riding = route.legs.reduce((sum, l) => sum + l.durationS, 0);
    expect(route.durationS).toBeGreaterThan(riding);
    expect(route.distanceM).toBeGreaterThan(0);
  });
});
