// The Aqua Line, run by the Noida Metro Rail Corporation (NMRC), checked on 2026-12-22.
// Station order and run times come from NMRC's train timings (nmrcnoida.com), coordinates from
// OpenStreetMap. The extension from Sector 51 towards Greater Noida West isn't open, so it isn't here.
import type { NetworkSource } from "../types";

export const nmrcAqua = {
  lines: [
    {"id":"aqua","code":"AQ","name":"Aqua Line","color":"#00A9B5","operator":"NMRC","stationIds":["noida-sector-51","noida-sector-50","noida-sector-76","noida-sector-101","noida-sector-81","nsez","noida-sector-83","noida-sector-137","noida-sector-142","noida-sector-143","noida-sector-144","noida-sector-145","noida-sector-146","noida-sector-147","noida-sector-148","knowledge-park-ii","pari-chowk","alpha-1","delta-1","gnida-office","depot-station"],"isLoop":false},
  ],
  /** Seconds from each station to the next, stop included: the last train's timetable towards Depot. */
  runTimesS: {
    aqua: [115, 110, 108, 99, 174, 129, 133, 159, 104, 120, 113, 140, 124, 132, 209, 113, 145, 137, 113, 107],
  },
  // The covered skywalk between the Blue and Aqua lines, open since August 2026.
  walks: [{"fromStationId":"sector-52-noida","toStationId":"noida-sector-51","via":"covered skywalk","distanceM":400,"durationS":300}],
  stations: [
    {"id":"noida-sector-51","name":"Noida Sector 51","area":"Noida","location":{"lat":28.5857,"lng":77.3753},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"noida-sector-50","name":"Noida Sector 50","area":"Noida","location":{"lat":28.5744,"lng":77.3782},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"noida-sector-76","name":"Noida Sector 76","area":"Noida","location":{"lat":28.5653,"lng":77.3797},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"noida-sector-101","name":"Noida Sector 101","area":"Noida","location":{"lat":28.556,"lng":77.3849},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"noida-sector-81","name":"Noida Sector 81","area":"Noida","location":{"lat":28.5493,"lng":77.3899},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"nsez","name":"NSEZ","area":"Noida","location":{"lat":28.5324,"lng":77.3948},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"noida-sector-83","name":"Noida Sector 83","area":"Noida","location":{"lat":28.5223,"lng":77.3964},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"noida-sector-137","name":"Noida Sector 137","area":"Noida","location":{"lat":28.5108,"lng":77.4036},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"noida-sector-142","name":"Noida Sector 142","area":"Noida","location":{"lat":28.499,"lng":77.4129},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"noida-sector-143","name":"Noida Sector 143","area":"Noida","location":{"lat":28.4943,"lng":77.4224},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"noida-sector-144","name":"Noida Sector 144","area":"Noida","location":{"lat":28.4863,"lng":77.4331},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"noida-sector-145","name":"Noida Sector 145","area":"Noida","location":{"lat":28.479,"lng":77.4424},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"noida-sector-146","name":"Noida Sector 146","area":"Noida","location":{"lat":28.4688,"lng":77.4552},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"noida-sector-147","name":"Noida Sector 147","area":"Noida","location":{"lat":28.4594,"lng":77.4661},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"noida-sector-148","name":"Noida Sector 148","area":"Noida","location":{"lat":28.4481,"lng":77.4766},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"knowledge-park-ii","name":"Knowledge Park II","area":"Greater Noida","location":{"lat":28.457,"lng":77.5002},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"pari-chowk","name":"Pari Chowk","area":"Greater Noida","location":{"lat":28.4634,"lng":77.5084},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"alpha-1","name":"Alpha 1","area":"Greater Noida","location":{"lat":28.471,"lng":77.5127},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"delta-1","name":"Delta 1","area":"Greater Noida","location":{"lat":28.4785,"lng":77.5257},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"gnida-office","name":"GNIDA Office","area":"Greater Noida","location":{"lat":28.4847,"lng":77.5365},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
    {"id":"depot-station","name":"Depot Station","area":"Greater Noida","location":{"lat":28.489,"lng":77.544},"platforms":[{"lineId":"aqua","level":"elevated","elevationM":12}]},
  ],
} satisfies Omit<NetworkSource, "network">;
