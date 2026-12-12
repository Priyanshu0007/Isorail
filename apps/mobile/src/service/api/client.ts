import { create, isAxiosError, type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';

import { logger } from '../logger';
import { toApiError } from './ApiError';
import { API_URL, REQUEST_TIMEOUT_MS } from './config';

const log = logger.child('api');

/**
 * The axios instance behind `api`. Only this folder and tests (to swap
 * `apiClient.defaults.adapter`) touch it; app code uses `api`.
 */
export const apiClient = create({
  baseURL: API_URL,
  timeout: REQUEST_TIMEOUT_MS,
  headers: { Accept: 'application/json' },
});

// --- Auth -------------------------------------------------------------------

type ApiAuth = {
  /** Returns the current access token, or null when signed out. */
  getAccessToken: () => string | null | Promise<string | null>;
  /** Called on a 401, e.g. to sign the user out. */
  onUnauthorized?: () => void;
};

let auth: ApiAuth | null = null;

/** Wire auth in once at startup (pass `null` to remove it). */
export const configureApiAuth = (next: ApiAuth | null) => {
  auth = next;
};

// --- Interceptors -------------------------------------------------------------

type TimedConfig = InternalAxiosRequestConfig & { metadata?: { startedAt: number } };

const describeRequest = (config?: AxiosRequestConfig) =>
  `${(config?.method ?? 'get').toUpperCase()} ${config?.url ?? ''}`;

apiClient.interceptors.request.use(async (config: TimedConfig) => {
  const token = await auth?.getAccessToken();
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  config.metadata = { startedAt: Date.now() };
  log.debug(`→ ${describeRequest(config)}`, config.params ? { params: config.params } : undefined);
  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    const startedAt = (response.config as TimedConfig).metadata?.startedAt;
    log.debug(`← ${response.status} ${describeRequest(response.config)}`, {
      ms: startedAt ? Date.now() - startedAt : undefined,
    });
    return response;
  },
  (error: unknown) => {
    const apiError = toApiError(error);
    const config = isAxiosError(error) ? error.config : undefined;
    if (apiError.kind !== 'cancelled') {
      log.warn(`✕ ${describeRequest(config)}`, {
        kind: apiError.kind,
        status: apiError.status,
        message: apiError.message,
      });
    }
    if (apiError.status === 401) auth?.onUnauthorized?.();
    return Promise.reject(apiError);
  },
);

// --- Typed facade -------------------------------------------------------------

/** What a call may pass to axios. Pass `signal` from the queryFn so unmounting cancels the request. */
export type ApiRequestConfig = Pick<AxiosRequestConfig, 'params' | 'headers' | 'signal' | 'timeout'>;

/**
 * Resolves with the response body; rejects with `ApiError` only.
 * The body is `unknown` until a mapper has checked it; pass `T` only for
 * bodies you have already validated elsewhere.
 */
export interface ApiClient {
  get<T = unknown>(url: string, config?: ApiRequestConfig): Promise<T>;
  delete<T = unknown>(url: string, config?: ApiRequestConfig): Promise<T>;
  post<T = unknown>(url: string, body?: unknown, config?: ApiRequestConfig): Promise<T>;
  put<T = unknown>(url: string, body?: unknown, config?: ApiRequestConfig): Promise<T>;
  patch<T = unknown>(url: string, body?: unknown, config?: ApiRequestConfig): Promise<T>;
}

export const api: ApiClient = {
  get: (url, config) => apiClient.get(url, config).then((r) => r.data),
  delete: (url, config) => apiClient.delete(url, config).then((r) => r.data),
  post: (url, body, config) => apiClient.post(url, body, config).then((r) => r.data),
  put: (url, body, config) => apiClient.put(url, body, config).then((r) => r.data),
  patch: (url, body, config) => apiClient.patch(url, body, config).then((r) => r.data),
};
