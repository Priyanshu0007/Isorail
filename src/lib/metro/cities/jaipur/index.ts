import type { CityDefinition } from "../define";
import { diagram } from "./diagram";
import { network } from "./network";
import { places } from "./places";

export const jaipur: CityDefinition = {
  id: "jaipur",
  name: "Jaipur",
  metro: "Jaipur Metro",
  center: { lat: 26.915, lng: 75.79 },
  operators: [
    {
      id: "JMRC",
      name: "Jaipur Metro",
      // JMRC's fare notification of 30 January 2025, in force from the next day.
      fares: { by: "stations", everyday: [[2, 10], [5, 15], [8, 25], [Infinity, 30]] },
      published: true,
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
