import type { CityDefinition } from "../define";
import { network } from "./network";
import { places } from "./places";

export const kolkata: CityDefinition = {
  id: "kolkata",
  name: "Kolkata",
  metro: "Kolkata Metro",
  center: { lat: 22.5532, lng: 88.3695 },
  // Howrah Bridge.
  icon: "M3 21h26M10 25V8M22 25V8M3 19.5L10 8c3 5.5 9 5.5 12 0l7 11.5M6.5 21v-7.25M13.5 21v-9.25M18.5 21v-9.25M25.5 21v-7.25M8 25h4M20 25h4",
  operators: [
    {
      id: "MRK",
      name: "Kolkata Metro",
      // Every line has its own fare, and a trip on two costs both added up. The slabs are from
      // wbxpress.com and give the fares published for trips from the airport. They go by distance
      // and ours is measured on the map.
      fares: {
        by: "km",
        everyday: [[2, 5], [5, 10], [10, 20], [Infinity, 30]],
        eachLine: { blue: [[2, 5], [5, 10], [10, 15], [20, 20], [Infinity, 25]] },
      },
      published: "none",
    },
  ],
  network,
  phoneView: { center: { lat: 22.565, lng: 88.37 }, zoom: 10.8 },
  places,
  landing: {
    example: { from: "dakshineswar", to: "howrah" },
    search: { typed: "Tolly", finds: "mahanayak-uttam-kumar" },
    fares:
      "Both are estimates for now, and marked that way. Fares follow the published slabs line by line, and times are worked out from the length of the track.",
    sources:
      "Station and line data come from OpenStreetMap contributors and Wikipedia, checked in December 2026. Fares follow WBXPress’s list of Kolkata Metro’s slabs.",
  },
};
