// Navi Mumbai Metro's Line 1, built by CIDCO, checked on 2026-12-23. Station order, coordinates and
// track lengths come from OpenStreetMap, checked station by station against Wikipedia, which also
// gives the levels.
import type { NetworkSource } from "../../types";

export const network = {
  lines: [
    {"id":"line-1","code":"1","name":"Line 1","color":"#77248B","stationIds":["cbd-belapur","rbi-colony","belpada","utsav-chowk","kendriya-vihar","kharghar-village","central-park","pethpada","amandoot","pethalitaloja","pendhar"],"isLoop":false},
  ],
  trackM: {
    "line-1": [903, 808, 956, 855, 1389, 1179, 1143, 1383, 1088, 831],
  },
  stations: [
    {"id":"cbd-belapur","name":"CBD Belapur","location":{"lat":19.02066,"lng":73.04024},"platforms":[{"lineId":"line-1","level":"elevated","elevationM":12}]},
    {"id":"rbi-colony","name":"RBI Colony","location":{"lat":19.023,"lng":73.04795},"platforms":[{"lineId":"line-1","level":"elevated","elevationM":12}]},
    {"id":"belpada","name":"Belpada","location":{"lat":19.0253,"lng":73.05492},"platforms":[{"lineId":"line-1","level":"elevated","elevationM":12}]},
    {"id":"utsav-chowk","name":"Utsav Chowk","location":{"lat":19.03261,"lng":73.05894},"platforms":[{"lineId":"line-1","level":"elevated","elevationM":12}]},
    {"id":"kendriya-vihar","name":"Kendriya Vihar","location":{"lat":19.03769,"lng":73.06409},"platforms":[{"lineId":"line-1","level":"elevated","elevationM":12}]},
    {"id":"kharghar-village","name":"Kharghar Village","location":{"lat":19.04323,"lng":73.07434},"platforms":[{"lineId":"line-1","level":"elevated","elevationM":12}]},
    {"id":"central-park","name":"Central Park","location":{"lat":19.05368,"lng":73.07598},"platforms":[{"lineId":"line-1","level":"elevated","elevationM":12}]},
    {"id":"pethpada","name":"Pethpada","location":{"lat":19.06387,"lng":73.07735},"platforms":[{"lineId":"line-1","level":"elevated","elevationM":12}]},
    {"id":"amandoot","name":"Amandoot","location":{"lat":19.07369,"lng":73.08187},"platforms":[{"lineId":"line-1","level":"elevated","elevationM":12}]},
    {"id":"pethalitaloja","name":"Pethali–Taloja","location":{"lat":19.07464,"lng":73.09067},"platforms":[{"lineId":"line-1","level":"elevated","elevationM":12}]},
    {"id":"pendhar","name":"Pendhar","location":{"lat":19.07223,"lng":73.09786},"platforms":[{"lineId":"line-1","level":"elevated","elevationM":12}]},
  ],
} satisfies NetworkSource;
