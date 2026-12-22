// Agra's Yellow Line, run by the Uttar Pradesh Metro Rail Corporation (UPMRC), checked on 2026-12-22.
// Station order and levels come from Wikipedia, coordinates from OpenStreetMap. The stations from
// Mankameshwar to Sikandra and the Blue Line aren't open, so they aren't here.
import type { NetworkSource } from "../../types";

export const network = {
  lines: [
    {"id":"yellow","code":"YL","name":"Yellow Line","color":"#F2B705","stationIds":["mankameshwar","dr-ambedkar-chowk","taj-mahal","fatehabad-road","shaheed-captain-shubham-gupta","taj-east-gate"],"isLoop":false},
  ],
  stations: [
    {"id":"mankameshwar","name":"Mankameshwar","location":{"lat":27.1783,"lng":78.0171},"platforms":[{"lineId":"yellow","level":"underground","elevationM":-16}]},
    {"id":"dr-ambedkar-chowk","name":"Dr. Ambedkar Chowk","location":{"lat":27.175,"lng":78.0222},"platforms":[{"lineId":"yellow","level":"underground","elevationM":-16}]},
    {"id":"taj-mahal","name":"Taj Mahal","location":{"lat":27.1681,"lng":78.036},"platforms":[{"lineId":"yellow","level":"underground","elevationM":-16}]},
    {"id":"fatehabad-road","name":"Fatehabad Road","location":{"lat":27.1602,"lng":78.0427},"platforms":[{"lineId":"yellow","level":"elevated","elevationM":12}]},
    {"id":"shaheed-captain-shubham-gupta","name":"Shaheed Captain Shubham Gupta","location":{"lat":27.1578,"lng":78.0507},"platforms":[{"lineId":"yellow","level":"elevated","elevationM":12}]},
    {"id":"taj-east-gate","name":"Taj East Gate","location":{"lat":27.1584,"lng":78.0579},"platforms":[{"lineId":"yellow","level":"elevated","elevationM":12}]},
  ],
} satisfies NetworkSource;
