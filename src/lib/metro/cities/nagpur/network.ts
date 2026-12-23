// Nagpur Metro, run by Maha Metro, checked on 2026-12-23. Station order, coordinates and track
// lengths come from OpenStreetMap, checked station by station against Wikipedia, which also gives
// the levels.
import type { NetworkSource } from "../../types";

export const network = {
  lines: [
    {"id":"orange","code":"OL","name":"Orange Line","color":"#F58220","stationIds":["automotive-square","nari-road","indora-square","kadvi-square","gaddi-godam-square","kasturchand-park","zero-mile-freedom-park","sitabuldi","congress-nagar","rahate-colony","ajni-square","chhatrapati-square","jaiprakash-nagar","ujjwal-nagar","airport","airport-south","new-airport","khapri"],"isLoop":false},
    {"id":"aqua","code":"AL","name":"Aqua Line","color":"#00A6BF","stationIds":["lokmanya-nagar","bansi-nagar","vasudev-nagar","rachana-ring-road","subhash-nagar","dharampeth-college","lad-square","shankar-nagar-square","institution-of-engineers","jhansi-rani-square","sitabuldi","cotton-market","nagpur-railway-station","dosar-vaishya-square","agrasen-square","chitar-oli-chowk","telephone-exchange","ambedkar-square","vaishnodevi-square","prajapati-nagar"],"isLoop":false},
  ],
  trackM: {
    orange: [1254, 1141, 1035, 1198, 844, 861, 598, 1729, 1092, 1115, 1042, 632, 830, 1157, 877, 1537, 2035],
    aqua: [1280, 795, 1083, 1331, 802, 1175, 804, 909, 846, 535, 926, 603, 635, 860, 792, 820, 1169, 717, 1355],
  },
  stations: [
    {"id":"automotive-square","name":"Automotive Square","location":{"lat":21.18581,"lng":79.11977},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
    {"id":"nari-road","name":"Nari Road","location":{"lat":21.17942,"lng":79.10983},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
    {"id":"indora-square","name":"Indora Square","location":{"lat":21.17365,"lng":79.10073},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
    {"id":"kadvi-square","name":"Kadvi Square","location":{"lat":21.16863,"lng":79.0924},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
    {"id":"gaddi-godam-square","name":"Gaddi Godam Square","location":{"lat":21.16162,"lng":79.08374},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
    {"id":"kasturchand-park","name":"Kasturchand Park","location":{"lat":21.15436,"lng":79.0815},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
    {"id":"zero-mile-freedom-park","name":"Zero Mile Freedom Park","location":{"lat":21.1467,"lng":79.08065},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
    {"id":"sitabuldi","name":"Sitabuldi","location":{"lat":21.14168,"lng":79.0826},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12},{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"congress-nagar","name":"Congress Nagar","location":{"lat":21.1282,"lng":79.08257},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
    {"id":"rahate-colony","name":"Rahate Colony","location":{"lat":21.12766,"lng":79.0757},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
    {"id":"ajni-square","name":"Ajni Square","location":{"lat":21.11821,"lng":79.07213},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
    {"id":"chhatrapati-square","name":"Chhatrapati Square","location":{"lat":21.10912,"lng":79.06968},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
    {"id":"jaiprakash-nagar","name":"Jaiprakash Nagar","location":{"lat":21.10361,"lng":79.06821},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
    {"id":"ujjwal-nagar","name":"Ujjwal Nagar","location":{"lat":21.09635,"lng":79.06634},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
    {"id":"airport","name":"Airport","location":{"lat":21.08621,"lng":79.06381},"platforms":[{"lineId":"orange","level":"elevated","elevationM":12}]},
    {"id":"airport-south","name":"Airport South","location":{"lat":21.07905,"lng":79.06054},"platforms":[{"lineId":"orange","level":"at-grade","elevationM":0}]},
    {"id":"new-airport","name":"New Airport","location":{"lat":21.06603,"lng":79.05585},"platforms":[{"lineId":"orange","level":"at-grade","elevationM":0}]},
    {"id":"khapri","name":"Khapri","location":{"lat":21.04934,"lng":79.04785},"platforms":[{"lineId":"orange","level":"at-grade","elevationM":0}]},
    {"id":"lokmanya-nagar","name":"Lokmanya Nagar","location":{"lat":21.11082,"lng":79.00174},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"bansi-nagar","name":"Bansi Nagar","location":{"lat":21.11621,"lng":79.01259},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"vasudev-nagar","name":"Vasudev Nagar","location":{"lat":21.1188,"lng":79.01946},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"rachana-ring-road","name":"Rachana Ring Road","location":{"lat":21.12154,"lng":79.02941},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"subhash-nagar","name":"Subhash Nagar","location":{"lat":21.12333,"lng":79.04205},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"dharampeth-college","name":"Dharampeth College","location":{"lat":21.1287,"lng":79.04573},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"lad-square","name":"LAD Square","location":{"lat":21.13293,"lng":79.05479},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"shankar-nagar-square","name":"Shankar Nagar Square","location":{"lat":21.13623,"lng":79.06164},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"institution-of-engineers","name":"Institution of Engineers","location":{"lat":21.13833,"lng":79.07009},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"jhansi-rani-square","name":"Jhansi Rani Square","location":{"lat":21.14073,"lng":79.07782},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"cotton-market","name":"Cotton Market","location":{"lat":21.14599,"lng":79.08977},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"nagpur-railway-station","name":"Nagpur Railway Station","location":{"lat":21.15138,"lng":79.09042},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"dosar-vaishya-square","name":"Dosar Vaishya Square","location":{"lat":21.15296,"lng":79.09491},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"agrasen-square","name":"Agrasen Square","location":{"lat":21.15108,"lng":79.10293},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"chitar-oli-chowk","name":"Chitar Oli Chowk","location":{"lat":21.14967,"lng":79.11039},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"telephone-exchange","name":"Telephone Exchange","location":{"lat":21.14884,"lng":79.11823},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"ambedkar-square","name":"Ambedkar Square","location":{"lat":21.14833,"lng":79.12949},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"vaishnodevi-square","name":"Vaishnodevi Square","location":{"lat":21.14803,"lng":79.1364},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"prajapati-nagar","name":"Prajapati Nagar","location":{"lat":21.15022,"lng":79.14879},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
  ],
} satisfies NetworkSource;
