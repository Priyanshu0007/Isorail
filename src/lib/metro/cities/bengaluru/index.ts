import type { CityDefinition } from "../define";
import { network } from "./network";
import { places } from "./places";

export const bengaluru: CityDefinition = {
  id: "bengaluru",
  name: "Bengaluru",
  metro: "Namma Metro",
  center: { lat: 12.9383, lng: 77.6095 },
  // Vidhana Soudha.
  icon: "M4 27h24M5 27V18h22v9M11.5 18v-3h9v3M12.5 15a3.5 3.5 0 0 1 7 0M16 11.5V8M6 18a1.75 1.75 0 0 1 3.5 0M22.5 18a1.75 1.75 0 0 1 3.5 0M9 27v-5M12.5 27v-5M16 27v-5M19.5 27v-5M23 27v-5",
  operators: [
    {
      id: "BMRCL",
      name: "Namma Metro",
      // BMRCL’s slabs of February 2025. A 5% rise announced for February 2026 was put on hold.
      // They go by distance and ours is measured on the map, so a fare close to a slab’s edge can differ.
      fares: { by: "km", everyday: [[2, 10], [4, 20], [6, 30], [8, 40], [10, 50], [15, 60], [20, 70], [25, 80], [Infinity, 90]] },
      published: "none",
    },
  ],
  network,
  phoneView: { center: { lat: 12.965, lng: 77.6 }, zoom: 10.6 },
  places,
  landing: {
    example: { from: "indiranagar", to: "electronic-city" },
    search: { typed: "Maj", finds: "majestic" },
    fares:
      "Fares use BMRCL’s own slabs with distances we measured along the track, so both are marked as estimates. Times are worked out from the same distances.",
    sources:
      "Station and line data come from OpenStreetMap contributors and Wikipedia, checked in December 2026. Fares follow BMRCL’s slabs.",
  },
};
