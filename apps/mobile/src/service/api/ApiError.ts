import { isAxiosError, isCancel } from 'axios';

/**
 * - `network`: no response (offline, DNS, server down, CORS on web)
 * - `timeout`: no response within `REQUEST_TIMEOUT_MS`
 * - `http`: the server answered with a non-2xx status (see `status`)
 * - `cancelled`: the request was aborted (e.g. the screen unmounted)
 * - `parse`: the response did not match the expected shape
 * - `unknown`: anything else
 */
export type ApiErrorKind = 'network' | 'timeout' | 'http' | 'cancelled' | 'parse' | 'unknown';

type ApiErrorOptions = {
  status?: number;
  /** Machine-readable code from the server body, e.g. `not-found`. */
  code?: string;
  /** Extra detail: the server body, or validation issues for `parse`. */
  details?: unknown;
  cause?: unknown;
};

/** The only error type that leaves the api layer. */
export class ApiError extends Error {
  override readonly name = 'ApiError';
  readonly kind: ApiErrorKind;
  readonly status?: number;
  readonly code?: string;
  readonly details?: unknown;

  constructor(kind: ApiErrorKind, message: string, options: ApiErrorOptions = {}) {
    super(message, { cause: options.cause });
    this.kind = kind;
    this.status = options.status;
    this.code = options.code;
    this.details = options.details;
  }

  /** Worth trying again: the request never got an answer, or the server failed. */
  get isRetryable() {
    return this.kind === 'network' || this.kind === 'timeout' || (this.kind === 'http' && (this.status ?? 0) >= 500);
  }
}

export const isApiError = (error: unknown): error is ApiError => error instanceof ApiError;

/** The API answers errors as `{ error: 'not-found', message: '...' }`. */
function readErrorBody(data: unknown): { code?: string; message?: string } {
  if (typeof data !== 'object' || data === null) return {};
  const body = data as Record<string, unknown>;
  return {
    code: typeof body.error === 'string' ? body.error : undefined,
    message: typeof body.message === 'string' ? body.message : undefined,
  };
}

/** Normalises anything thrown by axios (or a mapper) into an `ApiError`. */
export function toApiError(error: unknown): ApiError {
  if (isApiError(error)) return error;

  if (isCancel(error)) {
    return new ApiError('cancelled', 'Request was cancelled', { cause: error });
  }

  if (isAxiosError(error)) {
    if (error.response) {
      const { status, data } = error.response;
      const body = readErrorBody(data);
      return new ApiError('http', body.message ?? `Request failed (${status})`, {
        status,
        code: body.code,
        details: data,
        cause: error,
      });
    }
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return new ApiError('timeout', 'The server took too long to respond', { cause: error });
    }
    if (error.code === 'ERR_CANCELED') {
      return new ApiError('cancelled', 'Request was cancelled', { cause: error });
    }
    return new ApiError('network', "Can't reach the server", { cause: error });
  }

  const message = error instanceof Error ? error.message : String(error);
  return new ApiError('unknown', message, { cause: error });
}
