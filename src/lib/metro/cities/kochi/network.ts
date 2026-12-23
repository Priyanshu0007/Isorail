// Kochi Metro, run by Kochi Metro Rail Limited (KMRL), checked on 2026-12-23. Station order,
// coordinates and track lengths come from OpenStreetMap, checked station by station against
// Wikipedia, which also gives the levels. The Kakkanad branch isn't open.
import type { NetworkSource } from "../../types";

export const network = {
  lines: [
    {"id":"blue","code":"BL","name":"Blue Line","color":"#008080","stationIds":["aluva","pulinchodu","companypady","ambattukavu","muttom","kalamassery","cochin-university","pathadipalam","edappally","changampuzha-park","palarivattom","jln-stadium","kaloor","town-hall","mg-road","maharajas-college","ernakulam-south","kadavanthra","elamkulam","vyttila","thaikoodam","pettah","vadakkekotta","sn-junction","thrippunithura-terminal"],"isLoop":false},
  ],
  trackM: {
    blue: [1783, 963, 995, 931, 2065, 1386, 1241, 1377, 1331, 1017, 1064, 1088, 480, 1207, 1172, 885, 1154, 1164, 1414, 1046, 1112, 1227, 725, 1022],
  },
  stations: [
    {"id":"aluva","name":"Aluva","location":{"lat":10.11023,"lng":76.34939},"platforms":[{"lineId":"blue","level":"elevated","elevationM":12}]},
    {"id":"pulinchodu","name":"Pulinchodu","location":{"lat":10.09503,"lng":76.34658},"platforms":[{"lineId":"blue","level":"elevated","elevationM":12}]},
    {"id":"companypady","name":"Companypady","location":{"lat":10.08728,"lng":76.34279},"platforms":[{"lineId":"blue","level":"elevated","elevationM":12}]},
    {"id":"ambattukavu","name":"Ambattukavu","location":{"lat":10.07923,"lng":76.33886},"platforms":[{"lineId":"blue","level":"elevated","elevationM":12}]},
    {"id":"muttom","name":"Muttom","location":{"lat":10.07274,"lng":76.33369},"platforms":[{"lineId":"blue","level":"elevated","elevationM":12}]},
    {"id":"kalamassery","name":"Kalamassery","location":{"lat":10.05859,"lng":76.32196},"platforms":[{"lineId":"blue","level":"elevated","elevationM":12}]},
    {"id":"cochin-university","name":"Cochin University","location":{"lat":10.0467,"lng":76.31827},"platforms":[{"lineId":"blue","level":"elevated","elevationM":12}]},
    {"id":"pathadipalam","name":"Pathadipalam","location":{"lat":10.03621,"lng":76.31444},"platforms":[{"lineId":"blue","level":"elevated","elevationM":12}]},
    {"id":"edappally","name":"Edappally","location":{"lat":10.02531,"lng":76.3085},"platforms":[{"lineId":"blue","level":"elevated","elevationM":12}]},
    {"id":"changampuzha-park","name":"Changampuzha Park","location":{"lat":10.01519,"lng":76.30237},"platforms":[{"lineId":"blue","level":"elevated","elevationM":12}]},
    {"id":"palarivattom","name":"Palarivattom","location":{"lat":10.00642,"lng":76.30482},"platforms":[{"lineId":"blue","level":"elevated","elevationM":12}]},
    {"id":"jln-stadium","name":"JLN Stadium","location":{"lat":10.00046,"lng":76.29926},"platforms":[{"lineId":"blue","level":"elevated","elevationM":12}]},
    {"id":"kaloor","name":"Kaloor","location":{"lat":9.99436,"lng":76.29151},"platforms":[{"lineId":"blue","level":"elevated","elevationM":12}]},
    {"id":"town-hall","name":"Town Hall","location":{"lat":9.99138,"lng":76.28836},"platforms":[{"lineId":"blue","level":"elevated","elevationM":12}]},
    {"id":"mg-road","name":"M.G. Road","location":{"lat":9.98345,"lng":76.28237},"platforms":[{"lineId":"blue","level":"elevated","elevationM":12}]},
    {"id":"maharajas-college","name":"Maharaja's College","location":{"lat":9.97328,"lng":76.28511},"platforms":[{"lineId":"blue","level":"elevated","elevationM":12}]},
    {"id":"ernakulam-south","name":"Ernakulam South","location":{"lat":9.96864,"lng":76.28956},"platforms":[{"lineId":"blue","level":"elevated","elevationM":12}]},
    {"id":"kadavanthra","name":"Kadavanthra","location":{"lat":9.96658,"lng":76.29819},"platforms":[{"lineId":"blue","level":"elevated","elevationM":12}]},
    {"id":"elamkulam","name":"Elamkulam","location":{"lat":9.96718,"lng":76.30844},"platforms":[{"lineId":"blue","level":"elevated","elevationM":12}]},
    {"id":"vyttila","name":"Vyttila","location":{"lat":9.96761,"lng":76.3205},"platforms":[{"lineId":"blue","level":"elevated","elevationM":12}]},
    {"id":"thaikoodam","name":"Thaikoodam","location":{"lat":9.96003,"lng":76.32368},"platforms":[{"lineId":"blue","level":"elevated","elevationM":12}]},
    {"id":"pettah","name":"Pettah","location":{"lat":9.95267,"lng":76.33011},"platforms":[{"lineId":"blue","level":"elevated","elevationM":12}]},
    {"id":"vadakkekotta","name":"Vadakkekotta","location":{"lat":9.95284,"lng":76.33953},"platforms":[{"lineId":"blue","level":"elevated","elevationM":12}]},
    {"id":"sn-junction","name":"S.N. Junction","location":{"lat":9.95466,"lng":76.34589},"platforms":[{"lineId":"blue","level":"elevated","elevationM":12}]},
    {"id":"thrippunithura-terminal","name":"Thrippunithura Terminal","location":{"lat":9.95063,"lng":76.35201},"platforms":[{"lineId":"blue","level":"elevated","elevationM":12}]},
  ],
} satisfies NetworkSource;
