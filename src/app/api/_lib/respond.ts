import type { z } from "zod";

import { getCity, type CityData } from "@/lib/metro/cities";
import type { ApiError } from "@/lib/metro/types";

export function apiError(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } } satisfies ApiError, { status });
}

/** The city an address names, or a 404 response. */
export async function cityFrom(params: Promise<{ city: string }>): Promise<{ city: CityData } | { response: Response }> {
  const { city: id } = await params;
  const city = getCity(id);
  return city ? { city } : { response: apiError(404, "unknown-city", `No city "${id}". GET /api/cities lists them.`) };
}

/** Parses query parameters with a schema; returns the data or a 400 response. */
export function parseQuery<S extends z.ZodType>(
  searchParams: URLSearchParams,
  schema: S,
): { data: z.output<S> } | { response: Response } {
  const parsed = schema.safeParse(Object.fromEntries(searchParams));
  if (parsed.success) return { data: parsed.data };
  const issue = parsed.error.issues[0];
  const where = issue?.path.join(".");
  return {
    response: apiError(400, "bad-request", `${where ? `${where}: ` : ""}${issue?.message ?? "Invalid query"}`),
  };
}
