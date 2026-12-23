import { joinNetworks } from "../../network";
import type { CityDefinition } from "../define";
import { diagram } from "./diagram";
import { dmrc } from "./dmrc";
import { dmrcLive } from "./live";
import { nmrc } from "./nmrc";
import { places } from "./places";

const CENTRE = { lat: 28.6328, lng: 77.2197 };

export const delhi: CityDefinition = {
  id: "delhi",
  name: "Delhi",
  metro: "Delhi Metro",
  center: CENTRE,
  // India Gate.
  icon: "M4 27h24M9 27V11M23 27V11M7.5 11h17V8h-17zM12 8V5h8v3M13 27v-8a3 3 0 0 1 6 0v8M9 15h2.5M20.5 15H23",
  operators: [
    {
      id: "DMRC",
      name: "Delhi Metro",
      // As revised in August 2025, used only when DMRC's own planner can't be reached.
      fares: {
        by: "km",
        everyday: [[2, 11], [5, 21], [12, 32], [21, 43], [32, 54], [Infinity, 64]],
        reduced: { on: ["sunday"], slabs: [[2, 11], [5, 11], [12, 21], [21, 32], [32, 43], [Infinity, 54]] },
        excludes: ["airport-express"],
      },
      published: "none",
    },
    {
      id: "NMRC",
      name: "Noida Metro",
      fares: {
        by: "stations",
        everyday: [[1, 10], [2, 15], [6, 20], [9, 30], [16, 40], [Infinity, 50]],
        reduced: { on: ["sunday", "national-holiday"], slabs: [[2, 10], [6, 15], [9, 20], [16, 30], [Infinity, 40]] },
      },
      published: "all",
    },
  ],
  network: joinNetworks(dmrc, nmrc),
  diagram,
  phoneView: { center: CENTRE, zoom: 10.6 },
  places,
  live: dmrcLive,
  landing: {
    // Our plan and DMRC's take the same route here, so the diagram doesn't change under the visitor
    // when the live answer arrives.
    example: { from: "hauz-khas", to: "ito" },
    search: { typed: "Raj", finds: "rajiv-chowk" },
    fares:
      "They come from DMRC, and from Noida Metro for the Aqua Line. When DMRC’s site is down, Isorail works its part out and marks it as an estimate.",
    sources:
      "Station and line data come from DMRC, imported on 13 December 2026. Aqua Line times and fares come from NMRC, and its station locations from OpenStreetMap contributors.",
  },
};
