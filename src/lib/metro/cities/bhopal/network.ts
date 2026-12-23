// Bhopal Metro's Orange Line, run by the Madhya Pradesh Metro Rail Corporation (MPMRCL), checked on
// 2026-12-23. Station order, coordinates and track lengths come from OpenStreetMap, checked station
// by station against Wikipedia, which also gives the levels. It is open from Subhash Nagar to AIIMS.
import type { NetworkSource } from "../../types";

export const network = {
  lines: [
    {"id":"orange","code":"OL","name":"Orange Line","color":"#FB4F14","stationIds":["subhash-nagar","kendriya-vidyalaya","board-office-square","mp-nagar","rani-kamalapati-railway-station","drm-office","alkapuri","aiims"],"isLoop":false},
  ],
  trackM: {
    orange: [974, 937, 651, 779, 842, 795, 1157],
  },
  stations: [
    {"id":"subhash-nagar","name":"Subhash Nagar","location":{"lat":23.24778,"lng":77.42998},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
    {"id":"kendriya-vidyalaya","name":"Kendriya Vidyalaya","location":{"lat":23.24025,"lng":77.43156},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
    {"id":"board-office-square","name":"Board Office Square","location":{"lat":23.23245,"lng":77.43165},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
    {"id":"mp-nagar","name":"MP Nagar","location":{"lat":23.22765,"lng":77.43518},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
    {"id":"rani-kamalapati-railway-station","name":"Rani Kamalapati Railway Station","area":"Habibganj","location":{"lat":23.22126,"lng":77.43833},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
    {"id":"drm-office","name":"DRM Office","location":{"lat":23.21613,"lng":77.44327},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
    {"id":"alkapuri","name":"Alkapuri","location":{"lat":23.21647,"lng":77.45104},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
    {"id":"aiims","name":"AIIMS","location":{"lat":23.20984,"lng":77.45603},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
  ],
} satisfies NetworkSource;
