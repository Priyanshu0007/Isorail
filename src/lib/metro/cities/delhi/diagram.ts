import type { Diagram } from "../../types";

/** Laid out on horizontals, verticals and 45° diagonals. */
export const diagram: Diagram = {
  lines: {
    red: [
      ["shaheed-sthal", 41, 9], ["welcome", 30, 9], ["kashmere-gate", 22, 9], ["inderlok", 16.5, 9], [15, 9],
      ["netaji-subhash-place", 13, 7], ["madhuban-chowk", 11, 5], ["rithala", 8, 2],
    ],
    yellow: [
      ["samaypur-badli", 12, 0], ["haiderpur-badli-mor", 14, 2], ["azadpur", 17, 5], [19, 7], [21, 7], [22, 8],
      ["kashmere-gate", 22, 9], ["new-delhi", 22, 12], ["rajiv-chowk", 22, 14], ["central-secretariat", 22, 17],
      ["dilli-haat-ina", 22, 21], ["hauz-khas", 22, 25], [22, 27], [18, 31], ["sikanderpur", 13, 31], [10, 31], [9, 32],
      ["millennium-city-centre-gurugram", 9, 34.5],
    ],
    blue: [
      ["dwarka-sector-21", 3, 24], [-1, 20], ["dwarka-kakrola", -1, 16], [-1, 15], [1, 13], ["janakpuri-west", 4, 13],
      ["rajouri-garden", 10, 13], ["kirti-nagar", 15, 13], [20.2, 13], [21.2, 14], ["rajiv-chowk", 22, 14],
      ["mandi-house", 25, 14], ["yamuna-bank", 29, 14], [30, 14], ["mayur-vihar-i", 33, 17], [38, 22],
      ["botanical-garden", 38, 25], [38, 26], [39, 27], [41, 27], [42, 26], ["noida-electronic-city", 42, 18],
    ],
    "blue-vaishali": [
      ["yamuna-bank", 29, 14], [31, 12], ["karkarduma", 32.8, 12], ["anand-vihar-isbt", 34.5, 12], ["vaishali", 38.5, 12],
    ],
    green: [
      ["kirti-nagar", 15, 13], [15, 12.4], [13.6, 11], ["ashok-park-main", 13, 11], ["punjabi-bagh-west", 10, 11],
      [6, 11], [4, 9], ["brig-hoshiar-singh", -4, 9],
    ],
    "green-branch": [["inderlok", 16.5, 9], [16.5, 9.6], [15.1, 11], ["ashok-park-main", 13, 11]],
    violet: [
      ["kashmere-gate", 22, 9], [25, 12], ["mandi-house", 25, 14], ["central-secretariat", 22, 17], [25, 20],
      ["lajpat-nagar", 25, 21], [25, 23], ["kalkaji-mandir", 27, 25], [28, 26], ["raja-nahar-singh", 28, 39],
    ],
    pink: [
      ["yamuna-vihar", 28.4, 4.9], [25.5, 2], ["majlis-park", 18, 2], [17.6, 2], [17, 2.6], ["azadpur", 17, 5],
      [17, 5.6], [15.6, 7], ["netaji-subhash-place", 13, 7], [11, 7], [10, 8], ["punjabi-bagh-west", 10, 11],
      ["rajouri-garden", 10, 13], [10, 17], [14, 21], ["dilli-haat-ina", 22, 21], ["lajpat-nagar", 25, 21], [29, 21],
      ["mayur-vihar-i", 33, 17], [35.8, 14.2], [35.8, 13.1], [35.05, 12.35],
      // Pink and Blue run side by side between these two.
      ["anand-vihar-isbt", 34.5, 12.35], ["karkarduma", 32.8, 12.35], [32.4, 12.35], [30, 9.95], ["welcome", 30, 9],
      ["maujpur-babarpur", 30, 6],
    ],
    "pink-extension": [["maujpur-babarpur", 30, 6], ["shiv-vihar", 30, 3]],
    magenta: [
      ["krishna-park-extension", 4, 11.5], ["janakpuri-west", 4, 13], [4, 15], [14, 25], ["hauz-khas", 22, 25],
      ["kalkaji-mandir", 27, 25], ["botanical-garden", 38, 25],
    ],
    "magenta-extension": [
      ["majlis-park", 18, 2], ["haiderpur-badli-mor", 14, 2], ["madhuban-chowk", 11, 5], ["deepali-chowk", 10, 6],
    ],
    grey: [["dwarka-kakrola", -1, 16], ["dhansa-bus-stand", -5, 16]],
    "airport-express": [
      ["new-delhi", 22, 12], [10, 24], ["dwarka-sector-21", 3, 24], ["yashobhoomi-dwarka-sector-25", 0, 24],
    ],
    "rapid-metro": [
      ["sector-55-56", 13, 37], ["sikanderpur", 13, 31],
      // A one-way loop: up the left side, over the top and back down to Phase 2.
      ["phase-2", 13, 29.6], [11.4, 28], ["belvedere-towers", 11.4, 27.4], [11.4, 26.2], ["cyber-city", 12.4, 26.2],
      ["moulsari-avenue", 13.6, 26.2], [14.6, 26.2], ["phase-3", 14.6, 27.4], [14.6, 28], ["phase-2", 13, 29.6],
    ],
    // Starts level with Sector 52 on the Blue line, a walk away.
    aqua: [
      ["noida-sector-51", 43.9, 24.78], [43.9, 34], [45.9, 36], [46.5, 36], ["depot-station", 49, 33.5],
    ],
  },
  // Central Delhi.
  opensOn: { x1: 15, x2: 30, y1: 9, y2: 25 },
  // Every bridge is between the two right stations.
  water: {
    name: "Yamuna",
    path: [[24.4, -60], [24.4, 7.2], [23.7, 7.9], [23.7, 9.2], [33.8, 19.3], [33.8, 22.9], [35.9, 25], [35.9, 90]],
    nameAt: [24.4, -4.5],
  },
};
