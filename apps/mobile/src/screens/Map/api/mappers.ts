import { NetworkMapSchema, RouteSchema, type NetworkMap, type Route } from '@isorail/shared';

import { parseResponse } from '@/service/api';

/** The API and the app share these zod schemas, so mapping is validation. */
export const toNetworkMap = (dto: unknown): NetworkMap => parseResponse(NetworkMapSchema, dto, 'network map');

export const toRoute = (dto: unknown): Route => parseResponse(RouteSchema, dto, 'route');
