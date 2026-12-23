// Indore Metro's Yellow Line, run by the Madhya Pradesh Metro Rail Corporation (MPMRCL), checked on
// 2026-12-23. Station order, coordinates and track lengths come from OpenStreetMap, checked station
// by station against Wikipedia, which also gives the levels. It is open from Gandhi Nagar to Malviya
// Nagar Chauraha (since 6 September 2026).
import type { NetworkSource } from "../../types";

export const network = {
  lines: [
    {"id":"yellow","code":"YL","name":"Yellow Line","color":"#EDB200","stationIds":["gandhi-nagar","maharani-lakshmi-bai","rani-avanti-bai-lodhi","rani-durgavati","veerangana-jhalkari-bai","super-corridor-2","super-corridor-1","bhawarsala-square","mr-10-road","isbt-mr-10-flyover","chandragupta-square","hira-nagar","bapat-square","meghdoot-garden","vijay-nagar-square","malviya-nagar-chauraha"],"isLoop":false},
  ],
  trackM: {
    yellow: [791, 1040, 1228, 1258, 1001, 1499, 1025, 1235, 1787, 798, 861, 773, 875, 611, 1150],
  },
  stations: [
    {"id":"gandhi-nagar","name":"Gandhi Nagar","location":{"lat":22.73898,"lng":75.79748},"platforms":[{"lineId":"yellow","level":"elevated","elevationM":12}]},
    {"id":"maharani-lakshmi-bai","name":"Maharani Lakshmi Bai","location":{"lat":22.74534,"lng":75.8009},"platforms":[{"lineId":"yellow","level":"elevated","elevationM":12}]},
    {"id":"rani-avanti-bai-lodhi","name":"Rani Avanti Bai Lodhi","location":{"lat":22.75409,"lng":75.80423},"platforms":[{"lineId":"yellow","level":"elevated","elevationM":12}]},
    {"id":"rani-durgavati","name":"Rani Durgavati","location":{"lat":22.76311,"lng":75.81113},"platforms":[{"lineId":"yellow","level":"elevated","elevationM":12}]},
    {"id":"veerangana-jhalkari-bai","name":"Veerangana Jhalkari Bai","location":{"lat":22.77182,"lng":75.81892},"platforms":[{"lineId":"yellow","level":"elevated","elevationM":12}]},
    {"id":"super-corridor-2","name":"Super Corridor 2","location":{"lat":22.77823,"lng":75.82578},"platforms":[{"lineId":"yellow","level":"elevated","elevationM":12}]},
    {"id":"super-corridor-1","name":"Super Corridor 1","location":{"lat":22.78663,"lng":75.83708},"platforms":[{"lineId":"yellow","level":"elevated","elevationM":12}]},
    {"id":"bhawarsala-square","name":"Bhawarsala Square","location":{"lat":22.78992,"lng":75.84612},"platforms":[{"lineId":"yellow","level":"elevated","elevationM":12}]},
    {"id":"mr-10-road","name":"MR-10 Road","location":{"lat":22.78284,"lng":75.85437},"platforms":[{"lineId":"yellow","level":"elevated","elevationM":12}]},
    {"id":"isbt-mr-10-flyover","name":"ISBT/MR-10 Flyover","location":{"lat":22.76956,"lng":75.86418},"platforms":[{"lineId":"yellow","level":"elevated","elevationM":12}]},
    {"id":"chandragupta-square","name":"Chandragupta Square","location":{"lat":22.76481,"lng":75.86984},"platforms":[{"lineId":"yellow","level":"elevated","elevationM":12}]},
    {"id":"hira-nagar","name":"Hira Nagar","location":{"lat":22.75964,"lng":75.87571},"platforms":[{"lineId":"yellow","level":"elevated","elevationM":12}]},
    {"id":"bapat-square","name":"Bapat Square","location":{"lat":22.7545,"lng":75.88019},"platforms":[{"lineId":"yellow","level":"elevated","elevationM":12}]},
    {"id":"meghdoot-garden","name":"Meghdoot Garden","location":{"lat":22.75266,"lng":75.88849},"platforms":[{"lineId":"yellow","level":"elevated","elevationM":12}]},
    {"id":"vijay-nagar-square","name":"Vijay Nagar Square","location":{"lat":22.75137,"lng":75.89428},"platforms":[{"lineId":"yellow","level":"elevated","elevationM":12}]},
    {"id":"malviya-nagar-chauraha","name":"Malviya Nagar Chauraha","area":"Radisson Square","location":{"lat":22.74737,"lng":75.90327},"platforms":[{"lineId":"yellow","level":"elevated","elevationM":12}]},
  ],
} satisfies NetworkSource;
