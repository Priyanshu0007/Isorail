import type { RouteMode } from '@isorail/shared';
import { queryOptions, skipToken, useQuery } from '@tanstack/react-query';

import type { ApiClient } from '@/service/api';
import { useDependencies } from '@/service/di';
import { withCache } from '@/service/query';

import { networkKeys } from './keys';
import { toNetworkMap, toRoute } from './mappers';

const DAY_MS = 24 * 60 * 60 * 1000;
const networkPath = (networkId: string) => `/v1/networks/${encodeURIComponent(networkId)}`;

/** Network data only changes on deploy: keep it on disk and refresh daily. */
export const networkMapQuery = (api: ApiClient, networkId: string) =>
  queryOptions({
    queryKey: networkKeys.map(networkId),
    queryFn: ({ signal }) => api.get(`${networkPath(networkId)}/map`, { signal }).then(toNetworkMap),
    staleTime: DAY_MS,
    ...withCache('persist'),
  });

export const useNetworkMapQuery = (networkId: string) => {
  const { api } = useDependencies();
  return useQuery(networkMapQuery(api, networkId));
};

export type RouteRequest = { from: string | null; to: string | null; mode: RouteMode };

/** Idle until both stations are picked. A route for the same inputs never changes while the app runs. */
export const routeQuery = (api: ApiClient, networkId: string, { from, to, mode }: RouteRequest) =>
  queryOptions({
    queryKey: networkKeys.route(networkId, from ?? '', to ?? '', mode),
    queryFn:
      from && to
        ? ({ signal }) =>
            api.get(`${networkPath(networkId)}/route`, { params: { from, to, mode }, signal }).then(toRoute)
        : skipToken,
    staleTime: Infinity,
    ...withCache('memory'),
  });

export const useRouteQuery = (networkId: string, request: RouteRequest) => {
  const { api } = useDependencies();
  return useQuery(routeQuery(api, networkId, request));
};
