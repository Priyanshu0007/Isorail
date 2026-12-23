import { citySummaries } from "@/lib/metro/cities";

/** `GET /api`: lists the endpoints so the API explains itself. */
export async function GET() {
  return Response.json({
    name: "Isorail metro API",
    cities: citySummaries().map((c) => c.id),
    endpoints: {
      "GET /api/cities": "Every city, with its centre and the size of its network",
      "GET /api/{city}/network": "Operators, lines, stations with coordinates, walks and the diagram, for drawing the map",
      "GET /api/{city}/lines": "Every line with its colour, terminals and station count",
      "GET /api/{city}/lines/{id}": "One line with its stations in running order",
      "GET /api/{city}/stations?q=&line=&limit=": "Search stations by name, town or station code, optionally on one line",
      "GET /api/{city}/stations/{id}": "One station with its lines and neighbouring stations",
      "GET /api/{city}/stations/nearby?lat=&lng=&limit=": "Stations closest to a point",
      "GET /api/{city}/places": "Well-known public places, each with its nearest station",
      "GET /api/{city}/journey?from=&to=&mode=fastest|least-interchanges&live=true|false":
        "Route, time and fare between two stations. `source` says whether they are the operator's own or an estimate",
      "GET /api/{city}/status": "Live service status per line, where the city has it and it can be reached",
    },
  });
}
