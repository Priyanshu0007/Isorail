import type { z } from "zod";

import type { ApiError } from "@/lib/metro/types";

export function apiError(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } } satisfies ApiError, { status });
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
