// Pure station search, shared by `GET /api/stations` and the station picker.

interface Searchable {
  name: string;
  code?: string | null;
  area?: string | null;
}

const normalise = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/**
 * Stations matching a free-text query, best first: the name starts with the
 * query (or the query is its station code), then a word starts with it, then it appears
 * anywhere, then a word of the station's town or other name starts with it. An empty query
 * returns every station alphabetically.
 */
export function searchStations<T extends Searchable>(stations: T[], query: string, limit = 40): T[] {
  const q = normalise(query);
  const byName = (a: T, b: T) => a.name.localeCompare(b.name);
  if (!q) return [...stations].sort(byName).slice(0, limit);

  const scored: { station: T; score: number }[] = [];
  for (const station of stations) {
    const name = normalise(station.name);
    const code = station.code?.toLowerCase();
    let score: number;
    if (name.startsWith(q) || code === q) score = 0;
    else if (` ${name}`.includes(` ${q}`)) score = 1;
    else if (name.includes(q) || name.replace(/ /g, "").includes(q.replace(/ /g, ""))) score = 2;
    else if (station.area && ` ${normalise(station.area)}`.includes(` ${q}`)) score = 3;
    else continue;
    scored.push({ station, score });
  }
  return scored
    .sort((a, b) => a.score - b.score || byName(a.station, b.station))
    .slice(0, limit)
    .map((s) => s.station);
}
