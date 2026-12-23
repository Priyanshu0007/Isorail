import type { CityDefinition } from "../define";
import { network } from "./network";
import { places } from "./places";

export const patna: CityDefinition = {
  id: "patna",
  name: "Patna",
  metro: "Patna Metro",
  center: { lat: 25.5849, lng: 85.1734 },
  // Golghar.
  icon: "M4 27h24M5.5 27C5.5 17 10 9 16 9s10.5 8 10.5 18M14 9V6.5h4V9M6.5 21.5c6 0 11.5-3.5 14-10M6 24.5c7 0 13-4 16-10.75M15 27v-1.5a2 2 0 0 1 4 0V27",
  operators: [
    {
      id: "PMRC",
      name: "Patna Metro",
      // From press reports. They go by distance and ours is measured on the map.
      fares: { by: "km", everyday: [[3, 15], [Infinity, 30]] },
      published: "none",
    },
  ],
  network,
  places,
  landing: {
    example: { from: "patliputra-bus-terminal", to: "malahi-pakri" },
    search: { typed: "Zero", finds: "zero-mile" },
    fares:
      "Both are estimates for now, and marked that way. Fares follow press reports, and times are worked out from the length of the track.",
    sources:
      "Station and line data come from OpenStreetMap contributors and Wikipedia, checked in December 2026. Fares follow press reports.",
  },
};
