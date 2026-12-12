import type { NetworkSourceInput, PlatformLevel } from '@isorail/shared';

/**
 * Delhi Metro (DMRC). SEED SUBSET: the central core of 4 lines (38 stations),
 * enough to build and test the 2D/3D map and routing end to end.
 *
 * Coordinates are approximate and elevations are typical values per level,
 * not surveyed. Replace with an import from OpenStreetMap / DMRC GTFS before launch.
 */

const U = 'underground';
const E = 'elevated';
type P = [lineId: string, level: PlatformLevel, elevationM: number];

const station = (id: string, name: string, lat: number, lng: number, ...platforms: P[]) => ({
  id,
  name,
  location: { lat, lng },
  platforms: platforms.map(([lineId, level, elevationM]) => ({ lineId, level, elevationM })),
});

export const delhiDmrc = {
  network: {
    id: 'delhi-dmrc',
    name: 'Delhi Metro',
    operator: 'Delhi Metro Rail Corporation',
    city: 'Delhi',
    country: 'IN',
    timezone: 'Asia/Kolkata',
    center: { lat: 28.6328, lng: 77.2197 },
  },
  lines: [
    {
      id: 'yellow',
      code: 'YL',
      name: 'Yellow Line',
      color: '#FFCB05',
      stationIds: [
        'vishwavidyalaya',
        'vidhan-sabha',
        'civil-lines',
        'kashmere-gate',
        'chandni-chowk',
        'chawri-bazar',
        'new-delhi',
        'rajiv-chowk',
        'patel-chowk',
        'central-secretariat',
        'udyog-bhawan',
        'lok-kalyan-marg',
        'jor-bagh',
        'dilli-haat-ina',
        'aiims',
        'green-park',
        'hauz-khas',
      ],
    },
    {
      id: 'blue',
      code: 'BL',
      name: 'Blue Line',
      color: '#1E63B5',
      stationIds: [
        'rajendra-place',
        'karol-bagh',
        'jhandewalan',
        'ramakrishna-ashram-marg',
        'rajiv-chowk',
        'barakhamba-road',
        'mandi-house',
        'supreme-court',
        'indraprastha',
        'yamuna-bank',
      ],
    },
    {
      id: 'violet',
      code: 'VL',
      name: 'Violet Line',
      color: '#8E3F98',
      stationIds: [
        'kashmere-gate',
        'lal-qila',
        'jama-masjid',
        'delhi-gate',
        'ito',
        'mandi-house',
        'janpath',
        'central-secretariat',
        'khan-market',
        'jawaharlal-nehru-stadium',
      ],
    },
    {
      id: 'red',
      code: 'RL',
      name: 'Red Line',
      color: '#E2231A',
      stationIds: ['pratap-nagar', 'pulbangash', 'tis-hazari', 'kashmere-gate', 'shastri-park', 'seelampur'],
    },
  ],
  stations: [
    // Yellow Line
    station('vishwavidyalaya', 'Vishwavidyalaya', 28.6949, 77.2147, ['yellow', U, -16]),
    station('vidhan-sabha', 'Vidhan Sabha', 28.6877, 77.2215, ['yellow', U, -16]),
    station('civil-lines', 'Civil Lines', 28.6769, 77.2249, ['yellow', U, -16]),
    station(
      'kashmere-gate',
      'Kashmere Gate',
      28.6675,
      77.2282,
      ['yellow', U, -15],
      ['violet', U, -30],
      ['red', E, 12],
    ),
    station('chandni-chowk', 'Chandni Chowk', 28.6578, 77.2301, ['yellow', U, -18]),
    station('chawri-bazar', 'Chawri Bazar', 28.6492, 77.2263, ['yellow', U, -24]),
    station('new-delhi', 'New Delhi', 28.6431, 77.2221, ['yellow', U, -18]),
    station('rajiv-chowk', 'Rajiv Chowk', 28.633, 77.2195, ['yellow', U, -20], ['blue', U, -10]),
    station('patel-chowk', 'Patel Chowk', 28.6229, 77.2141, ['yellow', U, -16]),
    station('central-secretariat', 'Central Secretariat', 28.6148, 77.2121, ['yellow', U, -15], ['violet', U, -25]),
    station('udyog-bhawan', 'Udyog Bhawan', 28.6114, 77.2118, ['yellow', U, -16]),
    station('lok-kalyan-marg', 'Lok Kalyan Marg', 28.5974, 77.2108, ['yellow', U, -16]),
    station('jor-bagh', 'Jor Bagh', 28.5873, 77.2124, ['yellow', U, -16]),
    station('dilli-haat-ina', 'Dilli Haat - INA', 28.5751, 77.2094, ['yellow', U, -16]),
    station('aiims', 'AIIMS', 28.5684, 77.2075, ['yellow', U, -16]),
    station('green-park', 'Green Park', 28.5596, 77.2066, ['yellow', U, -16]),
    station('hauz-khas', 'Hauz Khas', 28.5434, 77.2064, ['yellow', U, -18]),

    // Blue Line
    station('rajendra-place', 'Rajendra Place', 28.6425, 77.1782, ['blue', E, 12]),
    station('karol-bagh', 'Karol Bagh', 28.644, 77.1887, ['blue', E, 12]),
    station('jhandewalan', 'Jhandewalan', 28.6443, 77.2, ['blue', E, 12]),
    station('ramakrishna-ashram-marg', 'Ramakrishna Ashram Marg', 28.6393, 77.2085, ['blue', U, -12]),
    station('barakhamba-road', 'Barakhamba Road', 28.6299, 77.2242, ['blue', U, -14]),
    station('mandi-house', 'Mandi House', 28.6258, 77.2342, ['blue', U, -12], ['violet', U, -22]),
    station('supreme-court', 'Supreme Court', 28.6232, 77.2428, ['blue', E, 10]),
    station('indraprastha', 'Indraprastha', 28.6206, 77.2497, ['blue', E, 10]),
    station('yamuna-bank', 'Yamuna Bank', 28.6232, 77.2679, ['blue', E, 8]),

    // Violet Line
    station('lal-qila', 'Lal Qila', 28.6566, 77.2373, ['violet', U, -24]),
    station('jama-masjid', 'Jama Masjid', 28.6505, 77.2372, ['violet', U, -24]),
    station('delhi-gate', 'Delhi Gate', 28.64, 77.2407, ['violet', U, -22]),
    station('ito', 'ITO', 28.628, 77.2412, ['violet', U, -20]),
    station('janpath', 'Janpath', 28.6251, 77.2193, ['violet', U, -22]),
    station('khan-market', 'Khan Market', 28.603, 77.2283, ['violet', U, -18]),
    station('jawaharlal-nehru-stadium', 'Jawaharlal Nehru Stadium', 28.5905, 77.2335, ['violet', E, 10]),

    // Red Line
    station('pratap-nagar', 'Pratap Nagar', 28.6666, 77.1987, ['red', E, 12]),
    station('pulbangash', 'Pulbangash', 28.6664, 77.2077, ['red', E, 12]),
    station('tis-hazari', 'Tis Hazari', 28.667, 77.2166, ['red', E, 12]),
    station('shastri-park', 'Shastri Park', 28.6683, 77.2502, ['red', E, 8]),
    station('seelampur', 'Seelampur', 28.67, 77.2667, ['red', E, 12]),
  ],
} satisfies NetworkSourceInput;
