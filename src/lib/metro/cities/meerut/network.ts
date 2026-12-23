// Meerut Metro, run by the National Capital Region Transport Corporation (NCRTC), checked on
// 2026-12-23. Station order, coordinates and track lengths come from OpenStreetMap, checked station
// by station against Wikipedia, which also gives the levels. Only the metro is here, not the Namo
// Bharat trains to Delhi that share its track.
import type { NetworkSource } from "../../types";

export const network = {
  lines: [
    {"id":"line-1","code":"1","name":"Line 1","color":"#D8514D","stationIds":["meerut-south","partapur","rithani","shatabdi-nagar","brahmapuri","meerut-central","bhaisali","begumpul","mes-colony","daurli","meerut-north","modipuram"],"isLoop":false},
  ],
  trackM: {
    "line-1": [2609, 1481, 2183, 1781, 1511, 2039, 1115, 2150, 2825, 1408, 2116],
  },
  stations: [
    {"id":"meerut-south","name":"Meerut South","location":{"lat":28.90463,"lng":77.63277},"platforms":[{"lineId":"line-1","level":"elevated","elevationM":12}]},
    {"id":"partapur","name":"Partapur","location":{"lat":28.92207,"lng":77.65054},"platforms":[{"lineId":"line-1","level":"elevated","elevationM":12}]},
    {"id":"rithani","name":"Rithani","location":{"lat":28.93211,"lng":77.66052},"platforms":[{"lineId":"line-1","level":"elevated","elevationM":12}]},
    {"id":"shatabdi-nagar","name":"Shatabdi Nagar","location":{"lat":28.94784,"lng":77.67377},"platforms":[{"lineId":"line-1","level":"elevated","elevationM":12}]},
    {"id":"brahmapuri","name":"Brahmapuri","location":{"lat":28.96033,"lng":77.68474},"platforms":[{"lineId":"line-1","level":"elevated","elevationM":12}]},
    {"id":"meerut-central","name":"Meerut Central","location":{"lat":28.97289,"lng":77.69058},"platforms":[{"lineId":"line-1","level":"underground","elevationM":-16}]},
    {"id":"bhaisali","name":"Bhaisali","location":{"lat":28.98811,"lng":77.7003},"platforms":[{"lineId":"line-1","level":"underground","elevationM":-16}]},
    {"id":"begumpul","name":"Begumpul","location":{"lat":28.99674,"lng":77.70558},"platforms":[{"lineId":"line-1","level":"underground","elevationM":-16}]},
    {"id":"mes-colony","name":"MES Colony","location":{"lat":29.01597,"lng":77.70455},"platforms":[{"lineId":"line-1","level":"elevated","elevationM":12}]},
    {"id":"daurli","name":"Daurli","location":{"lat":29.04074,"lng":77.70679},"platforms":[{"lineId":"line-1","level":"elevated","elevationM":12}]},
    {"id":"meerut-north","name":"Meerut North","location":{"lat":29.05335,"lng":77.70799},"platforms":[{"lineId":"line-1","level":"elevated","elevationM":12}]},
    {"id":"modipuram","name":"Modipuram","location":{"lat":29.07233,"lng":77.70886},"platforms":[{"lineId":"line-1","level":"elevated","elevationM":12}]},
  ],
} satisfies NetworkSource;
