import type { NetworkMap, Route } from '@isorail/shared';

const station = (id: string, name: string, lat: number, lng: number) => ({
  id,
  name,
  location: { lat, lng },
  platforms: [{ lineId: 'yellow', level: 'underground' as const, elevationM: -15 }],
});

export const fakeMap: NetworkMap = {
  network: {
    id: 'test-metro',
    name: 'Test Metro',
    operator: 'Test',
    city: 'Testville',
    country: 'IN',
    timezone: 'Asia/Kolkata',
    center: { lat: 28.6, lng: 77.2 },
  },
  lines: [{ id: 'yellow', code: 'YL', name: 'Yellow Line', color: '#FFD400', stationIds: ['north', 'centre', 'south'], isLoop: false }],
  stations: [
    station('north', 'North Gate', 28.7, 77.2),
    station('centre', 'Central Square', 28.6, 77.2),
    station('south', 'South End', 28.5, 77.2),
  ],
  segments: [
    { id: 'yellow:north:centre', lineId: 'yellow', fromStationId: 'north', toStationId: 'centre', distanceM: 1200, durationS: 120 },
    { id: 'yellow:centre:south', lineId: 'yellow', fromStationId: 'centre', toStationId: 'south', distanceM: 1300, durationS: 130 },
  ],
  bounds: { minLat: 28.5, maxLat: 28.7, minLng: 77.2, maxLng: 77.2 },
};

export const fakeRoute: Route = {
  fromStationId: 'north',
  toStationId: 'south',
  mode: 'fastest',
  legs: [{ lineId: 'yellow', stationIds: ['north', 'centre', 'south'], distanceM: 2500, durationS: 250 }],
  interchanges: 0,
  distanceM: 2500,
  durationS: 300,
};
