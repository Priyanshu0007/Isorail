// Lucknow Metro's Red Line, run by the Uttar Pradesh Metro Rail Corporation (UPMRC), checked on
// 2026-12-23. Station order, coordinates and track lengths come from OpenStreetMap, checked station
// by station against Wikipedia, which also gives the levels. The Blue Line isn't open.
import type { NetworkSource } from "../../types";

export const network = {
  lines: [
    {"id":"red","code":"RL","name":"Red Line","color":"#D7263D","stationIds":["ccs-airport","amausi","transport-nagar","krishna-nagar","singar-nagar","alambagh","alambagh-bus-station","mawaiya","durgapuri","charbagh","hussainganj","sachivalaya","hazratganj","kd-singh-babu-stadium","vishwavidyalaya","it-college","badshah-nagar","lekhraj-market","bhootnath-market","indira-nagar","munshi-pulia"],"isLoop":false},
  ],
  trackM: {
    red: [1265, 769, 2079, 1073, 1362, 687, 817, 1178, 766, 1509, 693, 1402, 648, 1403, 1104, 1534, 1288, 855, 852, 2102],
  },
  stations: [
    {"id":"ccs-airport","name":"CCS Airport","location":{"lat":26.76628,"lng":80.88418},"platforms":[{"lineId":"red","level":"underground","elevationM":-16}]},
    {"id":"amausi","name":"Amausi","location":{"lat":26.77155,"lng":80.87878},"platforms":[{"lineId":"red","level":"elevated","elevationM":12}]},
    {"id":"transport-nagar","name":"Transport Nagar","location":{"lat":26.77764,"lng":80.88246},"platforms":[{"lineId":"red","level":"elevated","elevationM":12}]},
    {"id":"krishna-nagar","name":"Krishna Nagar","location":{"lat":26.7944,"lng":80.89174},"platforms":[{"lineId":"red","level":"elevated","elevationM":12}]},
    {"id":"singar-nagar","name":"Singar Nagar","location":{"lat":26.8031,"lng":80.89641},"platforms":[{"lineId":"red","level":"elevated","elevationM":12}]},
    {"id":"alambagh","name":"Alambagh","location":{"lat":26.81402,"lng":80.9025},"platforms":[{"lineId":"red","level":"elevated","elevationM":12}]},
    {"id":"alambagh-bus-station","name":"Alambagh Bus Station","location":{"lat":26.81849,"lng":80.90728},"platforms":[{"lineId":"red","level":"elevated","elevationM":12}]},
    {"id":"mawaiya","name":"Mawaiya","location":{"lat":26.82531,"lng":80.90984},"platforms":[{"lineId":"red","level":"elevated","elevationM":12}]},
    {"id":"durgapuri","name":"Durgapuri","location":{"lat":26.83202,"lng":80.91541},"platforms":[{"lineId":"red","level":"elevated","elevationM":12}]},
    {"id":"charbagh","name":"Charbagh","location":{"lat":26.83242,"lng":80.92311},"platforms":[{"lineId":"red","level":"elevated","elevationM":12}]},
    {"id":"hussainganj","name":"Hussainganj","location":{"lat":26.83843,"lng":80.93431},"platforms":[{"lineId":"red","level":"underground","elevationM":-16}]},
    {"id":"sachivalaya","name":"Sachivalaya","location":{"lat":26.84161,"lng":80.9399},"platforms":[{"lineId":"red","level":"underground","elevationM":-16}]},
    {"id":"hazratganj","name":"Hazratganj","location":{"lat":26.85001,"lng":80.94158},"platforms":[{"lineId":"red","level":"underground","elevationM":-16}]},
    {"id":"kd-singh-babu-stadium","name":"KD Singh Babu Stadium","location":{"lat":26.85391,"lng":80.9368},"platforms":[{"lineId":"red","level":"elevated","elevationM":12}]},
    {"id":"vishwavidyalaya","name":"Vishwavidyalaya","area":"Lucknow University","location":{"lat":26.86551,"lng":80.93951},"platforms":[{"lineId":"red","level":"elevated","elevationM":12}]},
    {"id":"it-college","name":"IT College","location":{"lat":26.87105,"lng":80.94561},"platforms":[{"lineId":"red","level":"elevated","elevationM":12}]},
    {"id":"badshah-nagar","name":"Badshah Nagar","location":{"lat":26.87073,"lng":80.96106},"platforms":[{"lineId":"red","level":"elevated","elevationM":12}]},
    {"id":"lekhraj-market","name":"Lekhraj Market","location":{"lat":26.87095,"lng":80.97389},"platforms":[{"lineId":"red","level":"elevated","elevationM":12}]},
    {"id":"bhootnath-market","name":"Bhootnath Market","location":{"lat":26.87227,"lng":80.9823},"platforms":[{"lineId":"red","level":"elevated","elevationM":12}]},
    {"id":"indira-nagar","name":"Indira Nagar","location":{"lat":26.87277,"lng":80.99087},"platforms":[{"lineId":"red","level":"elevated","elevationM":12}]},
    {"id":"munshi-pulia","name":"Munshi Pulia","location":{"lat":26.8879,"lng":80.99584},"platforms":[{"lineId":"red","level":"elevated","elevationM":12}]},
  ],
} satisfies NetworkSource;
