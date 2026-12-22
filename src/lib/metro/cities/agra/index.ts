import type { CityDefinition } from "../define";
import { diagram } from "./diagram";
import { network } from "./network";
import { places } from "./places";

export const agra: CityDefinition = {
  id: "agra",
  name: "Agra",
  metro: "Agra Metro",
  center: { lat: 27.168, lng: 78.0375 },
  operators: [
    {
      id: "UPMRC",
      name: "Agra Metro",
      // As fare guides list them (yometro.com, agrametro.org). UPMRC's own table wasn't available to
      // check against: once it is, and `runTimesS` are its own too, this can be `published`.
      fares: { by: "stations", everyday: [[1, 10], [2, 15], [6, 20], [9, 30], [Infinity, 40]] },
      published: false,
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
