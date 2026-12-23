import type { CityDefinition } from "../define";
import { network } from "./network";
import { places } from "./places";

export const kochi: CityDefinition = {
  id: "kochi",
  name: "Kochi",
  metro: "Kochi Metro",
  center: { lat: 10.0304, lng: 76.3172 },
  // The Chinese fishing nets.
  icon: "M3 27h26M5 27L18 5.5M8.5 27v-5.5M18 5.5c-4.5 2-7.5 5.5-8 10M18 5.5c4.5 2 8.5 5.5 9.5 10M18 5.5V15M10 15.5c2.5 8.5 14.5 8.5 17.5 0-4.5-1.5-13-1.5-17.5 0zM14.5 14.75l7.5 6.25M22.5 14.75L15 21",
  operators: [
    {
      id: "KMRL",
      name: "Kochi Metro",
      // As fare guides list them. KMRL’s own chart wasn’t available to check against. They go by
      // distance and ours is measured on the map.
      fares: { by: "km", everyday: [[2, 10], [5, 20], [10, 30], [15, 40], [20, 50], [Infinity, 60]] },
      published: "none",
    },
  ],
  network,
  places,
  landing: {
    example: { from: "aluva", to: "mg-road" },
    search: { typed: "Eda", finds: "edappally" },
    fares:
      "Both are estimates for now, and marked that way. Fares follow the published slabs, and times are worked out from the length of the track.",
    sources:
      "Station and line data come from OpenStreetMap contributors and Wikipedia, checked in December 2026. Fares follow fare guides.",
  },
};
