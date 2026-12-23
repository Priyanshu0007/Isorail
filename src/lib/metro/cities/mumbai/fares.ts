// Station-to-station fares, in tens of rupees: see `FareChart`.
import type { FareChart } from "../../fare";

// Line 1’s fares, Versova to Ghatkopar.
export const line1Fares: FareChart = {
  by: "chart",
  tens: {
    "versova": "",
    "d-n-nagar": "1",
    "azad-nagar": "21",
    "andheri": "221",
    "western-express-highway": "2221",
    "chakala-jb-nagar": "32221",
    "airport-road": "332221",
    "marol-naka": "3322211",
    "saki-naka": "33322211",
    "asalpha": "433322221",
    "jagruti-nagar": "4433322211",
    "ghatkopar": "44433322211",
  },
};

// Line 3’s fares, Cuffe Parade to Aarey JVLR.
export const line3Fares: FareChart = {
  by: "chart",
  tens: {
    "cuffe-parade": "",
    "vidhan-bhavan": "1",
    "churchgate": "21",
    "hutatma-chowk": "211",
    "chhatrapati-shivaji-maharaj-terminus": "2211",
    "kalbadevi": "22211",
    "girgaon": "322211",
    "grant-road": "3322221",
    "jagannath-shankar-sheth": "43332221",
    "mahalaxmi": "433332221",
    "science-centre": "4443333221",
    "acharya-atre-chowk": "44443332221",
    "worli": "544444332221",
    "siddhivinayak": "5554444333221",
    "dadar": "55554444333221",
    "shitala-devi-mandir": "555555544433221",
    "dharavi": "6655555544443221",
    "bandra-kurla-complex": "66665555554443321",
    "bandra-colony": "666665555544433221",
    "santacruz": "6666665555554433221",
    "csmi-airport-t1": "76666666555554443222",
    "sahar-road": "777666666655554443221",
    "csmi-airport-t2": "7777666666555554433221",
    "marol-naka": "77777666666655544433221",
    "midcandheri": "777777766666555544433221",
    "seepz": "7777777666666555544432221",
    "aarey-jvlr": "77777777766666555544333221",
  },
};
