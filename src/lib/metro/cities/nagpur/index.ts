import type { CityDefinition } from "../define";
import { network } from "./network";
import { places } from "./places";

export const nagpur: CityDefinition = {
  id: "nagpur",
  name: "Nagpur",
  metro: "Nagpur Metro",
  center: { lat: 21.1176, lng: 79.0753 },
  // Deekshabhoomi.
  icon: "M4 27h24M6.5 22a9.5 9.5 0 0 1 19 0M4.5 22h23M6 27v-5M26 27v-5M14 12.5V10h4v2.5M12.5 10h7M16 10V5M13.5 27v-1.5a2.5 2.5 0 0 1 5 0V27",
  operators: [
    {
      id: "MahaMetro",
      name: "Nagpur Metro",
      // As yometro.com lists them. Maha Metro’s own table wasn’t available to check against.
      fares: { by: "km", everyday: [[2, 10], [4, 15], [6, 20], [10, 25], [14, 30], [16, 35], [Infinity, 41]] },
      published: "none",
    },
  ],
  network,
  places,
  landing: {
    example: { from: "airport", to: "nagpur-railway-station" },
    search: { typed: "Sita", finds: "sitabuldi" },
    fares:
      "Both are estimates for now, and marked that way. We haven’t been able to check the fares against Maha Metro’s own table, so confirm the price at the station.",
    sources:
      "Station and line data come from OpenStreetMap contributors and Wikipedia, checked in December 2026. Fares follow fare guides.",
  },
};
