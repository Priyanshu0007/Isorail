import type { RouteMode } from '@isorail/shared';

export const networkKeys = {
  all: ['networks'] as const,
  detail: (networkId: string) => [...networkKeys.all, networkId] as const,
  map: (networkId: string) => [...networkKeys.detail(networkId), 'map'] as const,
  route: (networkId: string, from: string, to: string, mode: RouteMode) =>
    [...networkKeys.detail(networkId), 'route', { from, to, mode }] as const,
};
