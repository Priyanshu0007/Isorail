import type { CityDefinition } from "../define";
import { diagram } from "./diagram";
import { network } from "./network";
import { places } from "./places";

export const agra: CityDefinition = {
  id: "agra",
  name: "Agra",
  metro: "Agra Metro",
  center: { lat: 27.168, lng: 78.0375 },
  // The Taj Mahal.
  icon: "M4 27h24M9.5 27V18h13v9M11.5 18c-2.8-4.4 2.3-6 4.5-10 2.2 4 7.3 5.6 4.5 10M16 8V5M13.5 27v-3.5a2.5 2.5 0 0 1 5 0V27M5.5 27V12M26.5 27V12M4.5 12h2M25.5 12h2M5.5 12v-2M26.5 12v-2",
  operators: [
    {
      id: "UPMRC",
      name: "Agra Metro",
      // As fare guides list them (yometro.com, agrametro.org). UPMRC's own table wasn't available to
      // check against: once it is, and `runTimesS` are its own too, this can be `published`.
      fares: { by: "stations", everyday: [[1, 10], [2, 15], [6, 20], [9, 30], [Infinity, 40]] },
      published: "none",
    },
  ],
  network,
  diagram,
  places,
  landing: {
    example: { from: "taj-east-gate", to: "mankameshwar" },
    search: { typed: "Amb", finds: "dr-ambedkar-chowk" },
    fares:
      "Both are estimates for now, and marked that way. We haven’t been able to check them against Agra Metro’s own tables, so confirm the price at the station.",
    sources:
      "Station order comes from Wikipedia, checked in December 2026, and station locations from OpenStreetMap contributors.",
  },
};
