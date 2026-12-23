import type { CityDefinition } from "../define";
import { network } from "./network";
import { places } from "./places";

export const naviMumbai: CityDefinition = {
  id: "navi-mumbai",
  name: "Navi Mumbai",
  metro: "Navi Mumbai Metro",
  center: { lat: 19.0476, lng: 73.0691 },
  // A flamingo, for the city’s creek.
  icon: "M8 28h12M14.5 28v-7.5M14.5 24l-3.5-2.5V20M5 14.5c3 0 4.5-2.5 8.5-2.5 3 0 5.5 1.5 5.5 4s-2.5 4.5-6 4.5c-4 0-6.5-2.5-8-6zM19 16c3-1 4-2.5 4-4.5 0-2.5-3-3-3-5.5a2.75 2.75 0 0 1 5.5 0l1.5 3.5-2.25-1.25",
  operators: [
    {
      id: "NMM",
      name: "Navi Mumbai Metro",
      // As CIDCO reduced them on 7 September 2024, from press reports. They go by distance and ours
      // is measured on the map.
      fares: { by: "km", everyday: [[4, 10], [8, 20], [Infinity, 30]] },
      published: "none",
    },
  ],
  network,
  places,
  landing: {
    example: { from: "cbd-belapur", to: "pendhar" },
    search: { typed: "Khar", finds: "kharghar-village" },
    fares:
      "Both are estimates for now, and marked that way. Fares follow the slabs CIDCO announced in September 2024, and times are worked out from the length of the track.",
    sources:
      "Station and line data come from OpenStreetMap contributors and Wikipedia, checked in December 2026. Fares follow press reports of CIDCO’s September 2024 slabs.",
  },
};
