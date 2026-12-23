import type { CityDefinition } from "../define";
import { network } from "./network";
import { places } from "./places";

export const bhopal: CityDefinition = {
  id: "bhopal",
  name: "Bhopal",
  metro: "Bhopal Metro",
  center: { lat: 23.2288, lng: 77.443 },
  // Taj-ul-Masajid.
  icon: "M4 27h24M5 27V10h3v17M24 27V10h3v17M5 10a1.5 1.5 0 0 1 3 0M24 10a1.5 1.5 0 0 1 3 0M6.5 8.5V6M25.5 8.5V6M8 18h16M12.5 18c-2-3.5 2-4.5 3.5-7 1.5 2.5 5.5 3.5 3.5 7M16 11V9M13 27v-3a3 3 0 0 1 6 0v3",
  operators: [
    {
      id: "MPMRCL",
      name: "Bhopal Metro",
      // As fare guides list them (yometro.com). MPMRCL’s own table wasn’t available to check against.
      fares: { by: "stations", everyday: [[2, 20], [5, 30], [Infinity, 40]] },
      published: "none",
    },
  ],
  network,
  places,
  landing: {
    example: { from: "subhash-nagar", to: "rani-kamalapati-railway-station" },
    search: { typed: "Rani", finds: "rani-kamalapati-railway-station" },
    fares:
      "Both are estimates for now, and marked that way. We haven’t been able to check them against Bhopal Metro’s own tables, so confirm the price at the station.",
    sources:
      "Station and line data come from OpenStreetMap contributors and Wikipedia, checked in December 2026. Fares follow fare guides.",
  },
};
