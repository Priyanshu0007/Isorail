// Patna Metro's Blue Line, checked on 2026-12-23. Station order, coordinates and track lengths come
// from OpenStreetMap, checked station by station against Wikipedia, which also gives the levels.
// Trains pass Khemnichak without stopping until it opens, so it isn't here.
import type { NetworkSource } from "../../types";

export const network = {
  lines: [
    {"id":"blue","code":"BL","name":"Blue Line","color":"#4169E1","stationIds":["patliputra-bus-terminal","zero-mile","bhootnath","malahi-pakri"],"isLoop":false},
  ],
  trackM: {
    blue: [1433, 1322, 2528],
  },
  stations: [
    {"id":"patliputra-bus-terminal","name":"Patliputra Bus Terminal","area":"New ISBT","location":{"lat":25.57632,"lng":85.18974},"platforms":[{"lineId":"blue","level":"elevated","elevationM":12}]},
    {"id":"zero-mile","name":"Zero Mile","location":{"lat":25.58565,"lng":85.18675},"platforms":[{"lineId":"blue","level":"elevated","elevationM":12}]},
    {"id":"bhootnath","name":"Bhootnath","location":{"lat":25.58545,"lng":85.17358},"platforms":[{"lineId":"blue","level":"elevated","elevationM":12}]},
    {"id":"malahi-pakri","name":"Malahi Pakri","location":{"lat":25.59351,"lng":85.1571},"platforms":[{"lineId":"blue","level":"elevated","elevationM":12}]},
  ],
} satisfies NetworkSource;
