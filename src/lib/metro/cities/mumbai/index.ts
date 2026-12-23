import type { CityDefinition } from "../define";
import { line1Fares, line3Fares } from "./fares";
import { network } from "./network";
import { places } from "./places";

export const mumbai: CityDefinition = {
  id: "mumbai",
  name: "Mumbai",
  metro: "Mumbai Metro",
  center: { lat: 19.0956, lng: 72.8782 },
  // The Gateway of India.
  icon: "M4 27h24M6 27V14h20v13M12 14v-1.5a4 4 0 0 1 8 0V14M16 8.5V6.5M6 14V9.5M26 14V9.5M12.5 27v-5.5a3.5 3.5 0 0 1 7 0V27M8.75 27v-4M23.25 27v-4",
  operators: [
    {
      id: "MMMOCL",
      name: "Maha Mumbai Metro",
      // MMMOCL’s own slabs. They go by distance and ours is measured on the map, so a fare close
      // to a slab’s edge can differ.
      fares: { by: "km", everyday: [[3, 10], [12, 20], [18, 30], [24, 40], [30, 50], [36, 60], [42, 70], [Infinity, 80]] },
      published: "none",
    },
    {
      id: "MMOPL",
      name: "Mumbai Metro One",
      // As mumbaimetrotimes.com lists them, station to station. MMOPL’s own chart wasn’t available to check against.
      fares: line1Fares,
      published: "none",
    },
    {
      id: "MMRC",
      name: "Mumbai Metro Line 3",
      // MMRC’s own station-to-station chart. It gives Science Centre to Marol Naka as ₹60 one way
      // and ₹50 the other; stations on both sides of the two cost ₹60, so that is used.
      fares: line3Fares,
      published: "fares",
    },
  ],
  network,
  phoneView: { center: { lat: 19.09, lng: 72.865 }, zoom: 10.6 },
  places,
  landing: {
    example: { from: "andheri-west", to: "bandra-kurla-complex" },
    search: { typed: "Dada", finds: "dadar" },
    fares:
      "Three companies run Mumbai’s metro and each sells its own ticket. Line 3 fares are from its own chart; the other fares, and all times, are marked as estimates.",
    sources:
      "Station and line data come from OpenStreetMap contributors and Wikipedia, checked in December 2026. Fares come from MMMOCL and MMRC, and for Line 1 from Mumbai Metro Times.",
  },
};
