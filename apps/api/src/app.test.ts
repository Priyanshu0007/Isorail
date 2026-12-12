import type { NetworkMap, NetworkSummary, Route } from '@isorail/shared';
import { describe, expect, it } from 'vitest';

import { createApp } from './app';

const app = createApp();
const get = (path: string) => app.request(path);

describe('API', () => {
  it('lists networks', async () => {
    const res = await get('/v1/networks');
    expect(res.status).toBe(200);
    const body = (await res.json()) as { networks: NetworkSummary[] };
    expect(body.networks.map((n) => n.id)).toContain('delhi-dmrc');
  });

  it('serves a cacheable map', async () => {
    const res = await get('/v1/networks/delhi-dmrc/map');
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toContain('s-maxage');
    const map = (await res.json()) as NetworkMap;
    expect(map.lines.length).toBeGreaterThan(0);
    expect(map.segments.length).toBeGreaterThan(0);
  });

  it('plans a route', async () => {
    const res = await get('/v1/networks/delhi-dmrc/route?from=chandni-chowk&to=karol-bagh');
    expect(res.status).toBe(200);
    const route = (await res.json()) as Route;
    expect(route.legs.map((l) => l.lineId)).toEqual(['yellow', 'blue']);
  });

  it('finds nearby stations', async () => {
    const res = await get('/v1/networks/delhi-dmrc/stations/nearby?lat=28.6329&lng=77.2196&limit=1');
    const body = (await res.json()) as { stations: { station: { id: string } }[] };
    expect(body.stations[0]!.station.id).toBe('rajiv-chowk');
  });

  it('returns 404 for unknown networks and stations', async () => {
    expect((await get('/v1/networks/atlantis/map')).status).toBe(404);
    expect((await get('/v1/networks/delhi-dmrc/route?from=nowhere&to=aiims')).status).toBe(404);
  });

  it('returns 400 for invalid queries', async () => {
    expect((await get('/v1/networks/delhi-dmrc/stations/nearby?lat=abc&lng=1')).status).toBe(400);
    expect((await get('/v1/networks/delhi-dmrc/route?from=aiims')).status).toBe(400);
  });
});
