import type { CityDefinition } from "../define";
import { network } from "./network";
import { places } from "./places";

export const hyderabad: CityDefinition = {
  id: "hyderabad",
  name: "Hyderabad",
  metro: "Hyderabad Metro",
  center: { lat: 17.4243, lng: 78.4666 },
  // Charminar.
  icon: "M4 27h24M6 27V11h3.5v16M22.5 27V11H26v16M6 11a1.75 1.75 0 0 1 3.5 0M22.5 11a1.75 1.75 0 0 1 3.5 0M7.75 9.25V6.5M24.25 9.25V6.5M9.5 14.5h13M9.5 18h13M12 27v-2a4 4 0 0 1 8 0v2M14 18v-3.5M18 18v-3.5",
  operators: [
    {
      id: "HMRL",
      name: "Hyderabad Metro",
      // The operator’s slabs, in force since 24 May 2025.
      // They go by distance and ours is measured on the map, so a fare close to a slab’s edge can differ.
      fares: { by: "km", everyday: [[2, 11], [4, 17], [6, 28], [9, 37], [12, 47], [15, 51], [18, 56], [21, 61], [24, 65], [Infinity, 69]] },
      published: "none",
    },
  ],
  network,
  phoneView: { center: { lat: 17.42, lng: 78.46 }, zoom: 11 },
  places,
  landing: {
    example: { from: "hitec-city", to: "mg-bus-station" },
    search: { typed: "Amee", finds: "ameerpet" },
    fares:
      "Fares use the operator’s own slabs with distances we measured along the track, so both are marked as estimates. Times are worked out from the same distances.",
    sources:
      "Station and line data come from OpenStreetMap contributors and Wikipedia, checked in December 2026. Fares follow Hyderabad Metro’s slabs of May 2025.",
  },
};
