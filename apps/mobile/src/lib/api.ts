import type { NetworkMap, NetworkSummary, Route, RouteMode } from '@isorail/shared';

import { API_URL } from '@/constants/config';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { signal });
  } catch (err) {
    if (signal?.aborted) throw err;
    throw new ApiError(`Can't reach the Isorail API at ${API_URL}. Is it running?`, 0);
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { message?: string } | null;
    throw new ApiError(body?.message ?? `Request failed (${res.status})`, res.status);
  }
  return (await res.json()) as T;
}

const network = (id: string) => `/v1/networks/${encodeURIComponent(id)}`;

export const api = {
  listNetworks: (signal?: AbortSignal) => get<{ networks: NetworkSummary[] }>('/v1/networks', signal),
  getMap: (networkId: string, signal?: AbortSignal) => get<NetworkMap>(`${network(networkId)}/map`, signal),
  getRoute: (networkId: string, from: string, to: string, mode: RouteMode, signal?: AbortSignal) =>
    get<Route>(`${network(networkId)}/route?${new URLSearchParams({ from, to, mode })}`, signal),
};
