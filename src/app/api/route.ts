/** `GET /api`: lists the endpoints so the API explains itself. */
export async function GET() {
  return Response.json({
    name: "Isorail Delhi Metro API",
    endpoints: {
      "GET /api/network": "Network, lines, stations with coordinates and walks between stations, for drawing the map",
      "GET /api/lines": "Every line with its colour, terminals and station count",
      "GET /api/lines/{id}": "One line with its stations in running order",
      "GET /api/stations?q=&line=&limit=": "Search stations by name, town or DMRC code, optionally on one line",
      "GET /api/stations/{id}": "One station with its lines and neighbouring stations",
      "GET /api/stations/nearby?lat=&lng=&limit=": "Stations closest to a point",
      "GET /api/places": "Well-known public places, each with its nearest station",
      "GET /api/journey?from=&to=&mode=fastest|least-interchanges&live=true|false":
        "Route, time and fare between two stations (DMRC's planner, or an estimate when it is unreachable; NMRC's published fares on the Aqua Line)",
      "GET /api/status": "Live service status per line from DMRC, when reachable",
    },
  });
}
