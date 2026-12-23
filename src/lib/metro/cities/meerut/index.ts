import type { CityDefinition } from "../define";
import { network } from "./network";
import { places } from "./places";

export const meerut: CityDefinition = {
  id: "meerut",
  name: "Meerut",
  metro: "Meerut Metro",
  center: { lat: 28.9885, lng: 77.6708 },
  // Ghanta Ghar, the clock tower.
  icon: "M4 27h24M12 27V10.5h8V27M10.75 10.5h10.5M12.5 10.5L16 5.5l3.5 5M16 5.5V4M18.25 15a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0M12 19.5H5V27M20 19.5h7V27M14 27v-2.5a2 2 0 0 1 4 0V27M8.5 27v-3M23.5 27v-3",
  operators: [
    {
      id: "NCRTC",
      name: "Meerut Metro",
      // These fit all but one of the 14 fares News24 and meerutmetro.in list; that one is below. NCRTC’s
      // own table wasn’t available to check against.
      fares: { by: "stations", everyday: [[2, 20], [4, 30], [5, 40], [9, 50], [Infinity, 60]], exceptions: [["meerut-south", "begumpul", 40]] },
      published: "none",
    },
  ],
  network,
  places,
  landing: {
    example: { from: "meerut-south", to: "begumpul" },
    search: { typed: "Begu", finds: "begumpul" },
    fares:
      "Both are estimates for now, and marked that way. We haven’t been able to check them against NCRTC’s own tables, so confirm the price at the station.",
    sources:
      "Station and line data come from OpenStreetMap contributors and Wikipedia, checked in December 2026. Fares follow fare guides.",
  },
};
