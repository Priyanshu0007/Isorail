import type { CityDefinition } from "../define";
import { network } from "./network";
import { places } from "./places";

export const kanpur: CityDefinition = {
  id: "kanpur",
  name: "Kanpur",
  metro: "Kanpur Metro",
  center: { lat: 26.4816, lng: 80.3039 },
  // The J.K. Temple.
  icon: "M4 27h24M12.5 27V17c0-4.5 2.5-6.5 3.5-10.5 1 4 3.5 6 3.5 10.5v10M6 27v-7c0-3 1.5-4 2.25-6.5C9 16 10.5 17 10.5 20v7M21.5 27v-7c0-3 1.5-4 2.25-6.5C24.5 16 26 17 26 20v7M12.5 17.5h7M16 6.5V4.5M14.5 27v-3a1.5 1.5 0 0 1 3 0v3",
  operators: [
    {
      id: "UPMRC",
      name: "Kanpur Metro",
      // As fare guides list them (yometro.com). UPMRC’s own table wasn’t available to check against.
      fares: { by: "stations", everyday: [[1, 10], [2, 15], [6, 20], [9, 30], [Infinity, 40]] },
      published: "none",
    },
  ],
  network,
  places,
  landing: {
    example: { from: "iit-kanpur", to: "kanpur-central" },
    search: { typed: "Moti", finds: "moti-jheel" },
    fares:
      "Both are estimates for now, and marked that way. We haven’t been able to check them against Kanpur Metro’s own tables, so confirm the price at the station.",
    sources:
      "Station and line data come from OpenStreetMap contributors and Wikipedia, checked in December 2026. Fares follow fare guides.",
  },
};
