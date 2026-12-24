/** 1432 → "24 min", 4232 → "1 h 11 min" */
export function formatDuration(seconds: number): string {
  const minutes = Math.max(1, Math.round(seconds / 60));
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/** 11600 → "11.6 km", 640 → "640 m" */
export function formatDistance(metres: number): string {
  if (metres < 1000) return `${Math.round(metres / 10) * 10} m`;
  return `${(metres / 1000).toFixed(metres < 10_000 ? 1 : 0)} km`;
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

interface Ticket {
  operator: string;
  amount: number;
}

/** "Two tickets: ₹21 for DMRC, ₹20 for NMRC" */
export function listTickets(tickets: Ticket[]): string {
  const count = ["No", "One", "Two", "Three", "Four"][tickets.length] ?? tickets.length;
  return `${count} tickets: ${tickets.map((t) => `₹${t.amount} for ${t.operator}`).join(", ")}`;
}

/** Whose tickets they are, each named once: "DMRC and NMRC". */
export const sellers = (tickets: Ticket[]): string =>
  new Intl.ListFormat("en-GB").format(new Set(tickets.map((t) => t.operator)));

/** Black or white, whichever has more contrast on a line colour. */
export function inkOn(hex: string): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  return luminance > 0.179 ? "#111418" : "#ffffff";
}

/** The lines serving a station, one per badge code (a branch shares its trunk's badge). */
export function linesOf<L extends { id: string; code: string }>(
  station: { platforms: { lineId: string }[] },
  linesById: Map<string, L>,
): L[] {
  const byCode = new Map<string, L>();
  for (const { lineId } of station.platforms) {
    const line = linesById.get(lineId);
    if (line && !byCode.has(line.code)) byCode.set(line.code, line);
  }
  return [...byCode.values()];
}

const clock = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });

/** "6:42 pm", where the reader is. */
export const formatClock = (at: number): string => clock.format(at);

/**
 * Drops long asides, for maps and signs: "Madhuban Chowk (earlier Pitampura)" → "Madhuban Chowk".
 * Short ones stay ("Airport (T - 3)"), and lists and tooltips keep the full name.
 */
export const shortName = (name: string): string => name.replace(/ \([^)]{7,}\)$/, "");
