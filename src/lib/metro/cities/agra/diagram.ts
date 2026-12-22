import type { Diagram } from "../../types";

/** From the old city down to the Taj, then east along Fatehabad Road. */
export const diagram: Diagram = {
  lines: {
    yellow: [
      ["mankameshwar", 0, 0], ["taj-mahal", 5, 5], ["fatehabad-road", 7.6, 7.6], [8.6, 8.6],
      ["shaheed-captain-shubham-gupta", 11.2, 8.6], ["taj-east-gate", 14.4, 8.6],
    ],
  },
  // It comes down past the Fort, turns behind the Taj and leaves to the north-east.
  water: {
    name: "Yamuna",
    path: [[3.8, -60], [3.8, -1], [5.4, 0.6], [8.6, 0.6], [12, -2.8], [60, -50.8]],
    nameAt: [7, 0.6],
  },
};
