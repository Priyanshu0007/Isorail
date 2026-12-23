import type { CityDefinition } from "../define";
import { diagram } from "./diagram";
import { network } from "./network";
import { places } from "./places";

export const jaipur: CityDefinition = {
  id: "jaipur",
  name: "Jaipur",
  metro: "Jaipur Metro",
  center: { lat: 26.915, lng: 75.79 },
  // Hawa Mahal.
  icon: "M4 27h24M6 27V17h4v-4.5h3V9a3 3 0 0 1 6 0v3.5h3V17h4v10M16 6V4M9 27v-4a1.75 1.75 0 0 1 3.5 0v4M14.25 27v-4a1.75 1.75 0 0 1 3.5 0v4M19.5 27v-4a1.75 1.75 0 0 1 3.5 0v4M14.25 17v-2.5a1.75 1.75 0 0 1 3.5 0V17z",
  operators: [
    {
      id: "JMRC",
      name: "Jaipur Metro",
      // JMRC's fare notification of 30 January 2025, in force from the next day.
      fares: { by: "stations", everyday: [[2, 10], [5, 15], [8, 25], [Infinity, 30]] },
      published: "all",
    },
  ],
  network,
  diagram,
  places,
  landing: {
    example: { from: "mansarovar", to: "badi-chaupar" },
    search: { typed: "Badi", finds: "badi-chaupar" },
    fares: "Fares are from JMRC’s own fare table, in force since January 2025. Times are from its public timetable.",
    sources:
      "Stations, fares and times come from the Jaipur Metro Rail Corporation (JMRC), checked in December 2026. Station locations come from OpenStreetMap contributors.",
  },
};
