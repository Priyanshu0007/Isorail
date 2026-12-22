import type { Diagram } from "../../types";

/** East out of Mansarovar, north past Civil Lines, then along the walled city's main street. */
export const diagram: Diagram = {
  lines: {
    pink: [
      ["mansarovar", 0, 14], ["new-aatish-market", 2.8, 14], [4, 14], [5, 13], ["vivek-vihar", 5, 11.8],
      ["shyam-nagar", 5, 9.6], [5, 8.6], ["ram-nagar", 6.2, 7.4], ["railway-station", 10.2, 3.4], [12.6, 1],
      ["sindhi-camp", 13.8, 1], ["badi-chaupar", 21.6, 1],
    ],
  },
};
