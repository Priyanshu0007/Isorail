// A typed wrapper around DMRC's website backend. Every response is validated with zod.
// DMRC sits behind Cloudflare, which answers bursts and many server IPs with a 403 HTML
// challenge, so callers must treat every call as fallible.
import "server-only";

import type { z } from "zod";

import {
  DmrcLineListSchema,
  DmrcLineStationListSchema,
  DmrcRouteSchema,
  DmrcStationSchema,
  type DmrcLine,
  type DmrcLineStation,
  type DmrcRoute,
  type DmrcStation,
} from "./schemas";

export const DMRC_BASE_URL = "https://backend.delhimetrorail.com/api/v2/en";

/** DMRC's two journey-planner modes. */
export type DmrcRouteMode = "least-distance" | "minimum-interchange";

export interface DmrcClient {
  lines(): Promise<DmrcLine[]>;
  lineStations(lineCode: string): Promise<DmrcLineStation[]>;
  station(stationCode: string): Promise<DmrcStation>;
  route(fromCode: string, toCode: string, mode: DmrcRouteMode, at?: Date): Promise<DmrcRoute>;
}

export interface DmrcClientOptions {
  baseUrl?: string;
  timeoutMs?: number;
  /** Extra attempts after a 403 / 429 / 5xx / network failure. */
  retries?: number;
  fetch?: typeof fetch;
}

export class DmrcError extends Error {
  constructor(
    message: string,
    readonly path: string,
    /** HTTP status, or undefined for network, timeout and parse failures. */
    readonly status?: number,
  ) {
    super(message);
    this.name = "DmrcError";
  }
}

const RETRYABLE_STATUS = new Set([403, 408, 425, 429, 500, 502, 503, 504]);
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** DMRC expects the journey time in IST as `YYYY-MM-DD HH:MM:SS.ffffff`. */
export function formatIstDateTime(date: Date): string {
  const ist = new Date(date.getTime() + 330 * 60_000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${ist.getUTCFullYear()}-${pad(ist.getUTCMonth() + 1)}-${pad(ist.getUTCDate())} ` +
    `${pad(ist.getUTCHours())}:${pad(ist.getUTCMinutes())}:${pad(ist.getUTCSeconds())}.000000`
  );
}

export function createDmrcClient({
  baseUrl = DMRC_BASE_URL,
  timeoutMs = 4_000,
  retries = 0,
  fetch: fetchImpl = globalThis.fetch,
}: DmrcClientOptions = {}): DmrcClient {
  const origin = new URL(baseUrl).origin.replace("backend.", "www.");

  const attempt = async (path: string): Promise<unknown> => {
    const res = await fetchImpl(`${baseUrl}${path}`, {
      headers: { Accept: "application/json", Origin: origin, Referer: `${origin}/` },
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
    if (!res.ok) throw new DmrcError(`DMRC responded ${res.status} for ${path}`, path, res.status);
    const text = await res.text();
    try {
      return JSON.parse(text) as unknown;
    } catch {
      // Cloudflare challenges come back as HTML; treat them as a block.
      throw new DmrcError(`DMRC returned non-JSON for ${path}`, path, 403);
    }
  };

  const get = async <S extends z.ZodType>(path: string, schema: S): Promise<z.output<S>> => {
    for (let n = 0; ; n++) {
      let raw: unknown;
      try {
        raw = await attempt(path);
      } catch (err) {
        const status = err instanceof DmrcError ? err.status : undefined;
        const retryable = status === undefined || RETRYABLE_STATUS.has(status);
        if (!retryable || n >= retries) {
          if (err instanceof DmrcError) throw err;
          throw new DmrcError(`DMRC request failed for ${path}: ${(err as Error).message}`, path);
        }
        await sleep(500 * 2 ** n);
        continue;
      }
      const parsed = schema.safeParse(raw);
      if (!parsed.success) {
        const issue = parsed.error.issues[0];
        throw new DmrcError(
          `Unexpected DMRC response for ${path}: ${issue?.path.join(".") ?? ""} ${issue?.message ?? ""}`.trim(),
          path,
        );
      }
      return parsed.data;
    }
  };

  const seg = encodeURIComponent;

  return {
    lines: () => get("/line_list", DmrcLineListSchema),
    lineStations: (lineCode) => get(`/station_by_line/${seg(lineCode)}`, DmrcLineStationListSchema),
    station: (stationCode) => get(`/station/${seg(stationCode)}`, DmrcStationSchema),
    route: (fromCode, toCode, mode, at = new Date()) =>
      get(
        `/station_route/${seg(fromCode)}/${seg(toCode)}/${mode}/${seg(formatIstDateTime(at))}`,
        DmrcRouteSchema,
      ),
  };
}
