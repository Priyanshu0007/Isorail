// Jaipur's Pink Line, run by the Jaipur Metro Rail Corporation (JMRC), checked on 2026-12-22.
// Station order, names and codes come from JMRC's fare notification of 30 January 2025, coordinates
// from OpenStreetMap. The extensions to Ajmer Road Chauraha and Transport Nagar aren't open, so they
// aren't here.
import type { NetworkSource } from "../../types";

export const network = {
  lines: [
    {"id":"pink","code":"PL","name":"Pink Line","color":"#E0559A","stationIds":["mansarovar","new-aatish-market","vivek-vihar","shyam-nagar","ram-nagar","civil-lines","railway-station","sindhi-camp","chandpole","chhoti-chaupar","badi-chaupar"],"isLoop":false},
  ],
  /** Seconds from each station to the next, stop included: the last train's public timetable towards Badi Chaupar. */
  runTimesS: {
    pink: [180, 180, 120, 120, 180, 240, 240, 180, 120, 120],
  },
  stations: [
    {"id":"mansarovar","code":"MSOR","name":"Mansarovar","location":{"lat":26.8796,"lng":75.7503},"platforms":[{"lineId":"pink","level":"elevated","elevationM":12}]},
    {"id":"new-aatish-market","code":"NAMT","name":"New Aatish Market","location":{"lat":26.8802,"lng":75.7645},"platforms":[{"lineId":"pink","level":"elevated","elevationM":12}]},
    {"id":"vivek-vihar","code":"VKVR","name":"Vivek Vihar","location":{"lat":26.8885,"lng":75.7684},"platforms":[{"lineId":"pink","level":"elevated","elevationM":12}]},
    {"id":"shyam-nagar","code":"SMNR","name":"Shyam Nagar","location":{"lat":26.8965,"lng":75.7706},"platforms":[{"lineId":"pink","level":"elevated","elevationM":12}]},
    {"id":"ram-nagar","code":"RMNR","name":"Ram Nagar","location":{"lat":26.9018,"lng":75.7747},"platforms":[{"lineId":"pink","level":"elevated","elevationM":12}]},
    {"id":"civil-lines","code":"CLJP","name":"Civil Lines","location":{"lat":26.9097,"lng":75.7813},"platforms":[{"lineId":"pink","level":"elevated","elevationM":12}]},
    {"id":"railway-station","code":"MRSN","name":"Railway Station","location":{"lat":26.9181,"lng":75.7901},"platforms":[{"lineId":"pink","level":"elevated","elevationM":12}]},
    {"id":"sindhi-camp","code":"SICP","name":"Sindhi Camp","location":{"lat":26.9225,"lng":75.7996},"platforms":[{"lineId":"pink","level":"elevated","elevationM":12}]},
    {"id":"chandpole","code":"CDPE","name":"Chandpole","location":{"lat":26.9266,"lng":75.8079},"platforms":[{"lineId":"pink","level":"underground","elevationM":-16}]},
    {"id":"chhoti-chaupar","code":"CTCP","name":"Chhoti Chaupar","location":{"lat":26.9247,"lng":75.8185},"platforms":[{"lineId":"pink","level":"underground","elevationM":-16}]},
    {"id":"badi-chaupar","code":"BICP","name":"Badi Chaupar","location":{"lat":26.923,"lng":75.8268},"platforms":[{"lineId":"pink","level":"underground","elevationM":-16}]},
  ],
} satisfies NetworkSource;
