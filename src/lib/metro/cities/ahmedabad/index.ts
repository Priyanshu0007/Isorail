import type { CityDefinition } from "../define";
import { network } from "./network";
import { places } from "./places";

export const ahmedabad: CityDefinition = {
  id: "ahmedabad",
  name: "Ahmedabad",
  metro: "Ahmedabad Metro",
  center: { lat: 23.1179, lng: 72.5963 },
  // The Sidi Saiyyed Mosque’s carved window.
  icon: "M4 27h24M6 27V15a10 10 0 0 1 20 0v12M16 27V11M16 24c-4 0-6-2-6-5.5M16 24c4 0 6-2 6-5.5M16 19c-3 0-4.5-1.75-4.5-4.5M16 19c3 0 4.5-1.75 4.5-4.5",
  operators: [
    {
      id: "GMRC",
      name: "Ahmedabad Metro",
      // Worked out from 86 trips on GMRC’s own planner: these slabs give the fare of every one,
      // with one exception it prices lower.
      fares: {
        by: "km",
        everyday: [[2.5, 5], [7.5, 10], [12.5, 15], [17.5, 20], [22.5, 25], [30, 30], [37.5, 35], [Infinity, 40]],
        exceptions: [["vastral-gam", "motera-stadium", 25]],
      },
      published: "all",
    },
  ],
  network,
  phoneView: { center: { lat: 23.06, lng: 72.59 }, zoom: 10.6 },
  places,
  landing: {
    example: { from: "apmc", to: "mahatma-mandir" },
    search: { typed: "Old", finds: "old-high-court" },
    fares:
      "Fares, distances and times between stations come from Ahmedabad Metro’s own route planner. The wait when you change trains is ours.",
    sources:
      "Station and line data come from OpenStreetMap contributors and Wikipedia, checked in December 2026. Fares, distances and times come from the Gujarat Metro Rail Corporation (GMRC).",
  },
};
