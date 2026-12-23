import type { CityDefinition } from "../define";
import { fares } from "./fares";
import { network } from "./network";
import { places } from "./places";

export const chennai: CityDefinition = {
  id: "chennai",
  name: "Chennai",
  metro: "Chennai Metro",
  center: { lat: 13.0824, lng: 80.1957 },
  // A temple gopuram.
  icon: "M4 27h24M7 27l1.75-6h14.5L25 27M10 21l1.5-5h9l1.5 5M12.5 16l1-4.5h5l1 4.5M13 11.5c0-3 6-3 6 0M14 8.75V7M16 8.75V6M18 8.75V7M14 27v-3h4v3",
  operators: [
    {
      id: "CMRL",
      name: "Chennai Metro",
      // CMRL’s own station-to-station chart of October 2026.
      fares: fares,
      published: "fares",
    },
  ],
  network,
  phoneView: { center: { lat: 13.06, lng: 80.23 }, zoom: 10.8 },
  places,
  landing: {
    example: { from: "chennai-airport", to: "egmore" },
    search: { typed: "Cent", finds: "central" },
    fares:
      "Fares are from Chennai Metro’s own station-to-station chart. Times are worked out from the length of the track and marked as estimates.",
    sources:
      "Station and line data come from OpenStreetMap contributors and Wikipedia, checked in December 2026. Fares come from Chennai Metro Rail Limited (CMRL).",
  },
};
