import type { CityDefinition } from "../define";
import { network } from "./network";
import { places } from "./places";

export const pune: CityDefinition = {
  id: "pune",
  name: "Pune",
  metro: "Pune Metro",
  center: { lat: 18.5645, lng: 73.7985 },
  // Shaniwar Wada.
  icon: "M4 27h24M5 27V15.5h6V27M21 27V15.5h6V27M5 15.5V13h1.75v1M9.25 14v-1H11v2.5M21 15.5V13h1.75v1M25.25 14v-1H27v2.5M11 18h10M12 18v-6h8v6M10.5 12l2-3h7l2 3zM16 18v-6M13.5 27v-3a2.5 2.5 0 0 1 5 0v3",
  operators: [
    {
      id: "MahaMetro",
      name: "Pune Metro",
      // As yometro.com and Punekar News (November 2026) list them. Wikipedia’s undated table is ₹5 lower
      // for many trips, and Maha Metro’s own wasn’t available to settle it.
      fares: { by: "km", everyday: [[1, 10], [2, 15], [4, 20], [8, 25], [16, 30], [Infinity, 35]] },
      published: "none",
    },
    {
      id: "PITCMRL",
      name: "Pune Metro Pink Line",
      // As reported when the line opened in November 2026.
      fares: { by: "km", everyday: [[2, 12], [4, 25], [8, 37], [12, 43], [18, 49], [Infinity, 62]] },
      published: "none",
    },
  ],
  network,
  places,
  landing: {
    example: { from: "pcmc", to: "deccan-gymkhana" },
    search: { typed: "Swar", finds: "swargate" },
    fares:
      "Both are estimates for now, and marked that way. The Pink Line has its own operator and its own ticket. Times are worked out from the length of the track.",
    sources:
      "Station and line data come from OpenStreetMap contributors and Wikipedia, checked in December 2026. Fares follow fare guides and press reports.",
  },
};
