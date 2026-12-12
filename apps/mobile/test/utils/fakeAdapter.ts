import { AxiosError, type AxiosAdapter, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';

import { apiClient } from '@/service/api';

type Reply = { status: number; data?: unknown } | { networkError: true } | { timeout: true };
export type FakeRoute = (config: InternalAxiosRequestConfig) => Reply | undefined;

/**
 * Fakes the network at the axios adapter, so the real `api`, interceptors and
 * error mapping all run. Returns a restore function: call it in `afterEach`.
 * Unmatched requests answer 404.
 */
export function fakeApi(route: FakeRoute) {
  const original = apiClient.defaults.adapter;
  const requests: InternalAxiosRequestConfig[] = [];

  const adapter: AxiosAdapter = async (config) => {
    requests.push(config);
    if (config.signal?.aborted) throw new AxiosError('canceled', AxiosError.ERR_CANCELED, config);
    const reply = route(config) ?? { status: 404, data: { error: 'not-found', message: `No fake for ${config.url}` } };
    if ('networkError' in reply) throw new AxiosError('Network Error', AxiosError.ERR_NETWORK, config);
    if ('timeout' in reply) throw new AxiosError('timeout exceeded', AxiosError.ECONNABORTED, config);
    const response: AxiosResponse = {
      data: reply.data,
      status: reply.status,
      statusText: String(reply.status),
      headers: {},
      config,
    };
    if (reply.status >= 400) {
      throw new AxiosError(`Request failed with status code ${reply.status}`, AxiosError.ERR_BAD_RESPONSE, config, null, response);
    }
    return response;
  };

  apiClient.defaults.adapter = adapter;
  return {
    requests,
    restore: () => {
      apiClient.defaults.adapter = original;
    },
  };
}
