import type { CityDefinition } from "../define";
import { network } from "./network";
import { places } from "./places";

export const lucknow: CityDefinition = {
  id: "lucknow",
  name: "Lucknow",
  metro: "Lucknow Metro",
  center: { lat: 26.8271, lng: 80.9373 },
  // Rumi Darwaza.
  icon: "M4 27h24M6.5 27V17.5a9.5 9.5 0 0 1 19 0V27M11.5 27v-8.5a4.5 4.5 0 0 1 9 0V27M14.5 8V5.5h3V8M16 5.5V4M16 14v-3M12.25 15.5l-2-2.25M19.75 15.5l2-2.25M11.5 19H8.75M20.5 19h2.75",
  operators: [
    {
      id: "UPMRC",
      name: "Lucknow Metro",
      // As fare guides list them (yometro.com). UPMRC’s own table wasn’t available to check against.
      fares: { by: "stations", everyday: [[1, 10], [2, 15], [6, 20], [9, 30], [13, 40], [17, 50], [Infinity, 60]] },
      published: "none",
    },
  ],
  network,
  places,
  landing: {
    example: { from: "ccs-airport", to: "hazratganj" },
    search: { typed: "Char", finds: "charbagh" },
    fares:
      "Both are estimates for now, and marked that way. We haven’t been able to check them against Lucknow Metro’s own tables, so confirm the price at the station.",
    sources:
      "Station and line data come from OpenStreetMap contributors and Wikipedia, checked in December 2026. Fares follow fare guides.",
  },
};
