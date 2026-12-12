import type { z } from 'zod';

import { ApiError } from './ApiError';

/**
 * Checks a response body against a zod schema (from `@isorail/shared`) and
 * returns the typed value. A mismatch throws `ApiError` kind `parse`, so query
 * errors stay `ApiError` all the way to the UI.
 */
export function parseResponse<Schema extends z.ZodType>(
  schema: Schema,
  data: unknown,
  what = 'response',
): z.output<Schema> {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  throw new ApiError('parse', `Unexpected ${what} from the server`, {
    details: result.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    cause: result.error,
  });
}
