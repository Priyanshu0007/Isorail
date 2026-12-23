// Kanpur Metro's Orange Line, run by the Uttar Pradesh Metro Rail Corporation (UPMRC), checked on
// 2026-12-23. Station order, coordinates and track lengths come from OpenStreetMap, checked station
// by station against Wikipedia, which also gives the levels. It is open from IIT Kanpur to Kanpur
// Central.
import type { NetworkSource } from "../../types";

export const network = {
  lines: [
    {"id":"orange","code":"OL","name":"Orange Line","color":"#FF6600","stationIds":["iit-kanpur","kalyanpur","spm-hospital","vishwavidyalaya","gurudev-chauraha","geeta-nagar","rawatpur","llr-hospital","moti-jheel","chunniganj","naveen-market","bada-chauraha","nayaganj","kanpur-central"],"isLoop":false},
  ],
  trackM: {
    orange: [743, 850, 892, 1770, 928, 917, 1242, 631, 2205, 902, 710, 1423, 1429],
  },
  stations: [
    {"id":"iit-kanpur","name":"IIT Kanpur","location":{"lat":26.5092,"lng":80.24829},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
    {"id":"kalyanpur","name":"Kalyanpur","location":{"lat":26.50372,"lng":80.25255},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
    {"id":"spm-hospital","name":"SPM Hospital","location":{"lat":26.49888,"lng":80.25889},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
    {"id":"vishwavidyalaya","name":"Vishwavidyalaya","location":{"lat":26.49643,"lng":80.26743},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
    {"id":"gurudev-chauraha","name":"Gurudev Chauraha","location":{"lat":26.49156,"lng":80.28437},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
    {"id":"geeta-nagar","name":"Geeta Nagar","location":{"lat":26.48698,"lng":80.29213},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
    {"id":"rawatpur","name":"Rawatpur","location":{"lat":26.48282,"lng":80.30006},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
    {"id":"llr-hospital","name":"LLR Hospital","location":{"lat":26.47925,"lng":80.31157},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
    {"id":"moti-jheel","name":"Moti Jheel","location":{"lat":26.47911,"lng":80.31789},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
    {"id":"chunniganj","name":"Chunniganj","location":{"lat":26.477,"lng":80.33705},"platforms":[{"lineId":"orange","level":"underground","elevationM":-16}]},
    {"id":"naveen-market","name":"Naveen Market","location":{"lat":26.474,"lng":80.34544},"platforms":[{"lineId":"orange","level":"underground","elevationM":-16}]},
    {"id":"bada-chauraha","name":"Bada Chauraha","location":{"lat":26.47267,"lng":80.35239},"platforms":[{"lineId":"orange","level":"underground","elevationM":-16}]},
    {"id":"nayaganj","name":"Nayaganj","location":{"lat":26.46417,"lng":80.35946},"platforms":[{"lineId":"orange","level":"underground","elevationM":-16}]},
    {"id":"kanpur-central","name":"Kanpur Central","location":{"lat":26.45391,"lng":80.35178},"platforms":[{"lineId":"orange","level":"underground","elevationM":-16}]},
  ],
} satisfies NetworkSource;
