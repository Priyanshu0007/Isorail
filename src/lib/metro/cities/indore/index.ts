import type { CityDefinition } from "../define";
import { network } from "./network";
import { places } from "./places";

export const indore: CityDefinition = {
  id: "indore",
  name: "Indore",
  metro: "Indore Metro",
  center: { lat: 22.7645, lng: 75.8504 },
  // Rajwada Palace.
  icon: "M4 27h24M10 27V7.5h12V27M9 7.5h14M12 7.5V5h8v2.5M10 12.5h12M10 17.5h12M14 12.5v-2M18 12.5v-2M14 17.5v-2M18 17.5v-2M10 20H4.5v7M22 20h5.5v7M13.5 27v-3a2.5 2.5 0 0 1 5 0v3",
  operators: [
    {
      id: "MPMRCL",
      name: "Indore Metro",
      // MPMRCL’s own chart covers only the first five stations. Past five stops these are a fare
      // guide’s (yometro.com), so they are the least certain fares here.
      fares: { by: "stations", everyday: [[2, 20], [5, 30], [8, 40], [11, 50], [14, 60], [Infinity, 80]] },
      published: "none",
    },
  ],
  network,
  places,
  landing: {
    example: { from: "gandhi-nagar", to: "vijay-nagar-square" },
    search: { typed: "Bap", finds: "bapat-square" },
    fares:
      "Both are estimates for now, and marked that way. Indore Metro has only published fares for its first five stations, so confirm the price of a longer trip at the counter.",
    sources:
      "Station and line data come from OpenStreetMap contributors and Wikipedia, checked in December 2026. Fares follow the operator’s chart for the first five stations and fare guides beyond them.",
  },
};
