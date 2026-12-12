import { zValidator } from '@hono/zod-validator';
import { findRoute, nearestStations, RouteError, RouteModeSchema, summarizeNetwork } from '@isorail/shared';
import { Hono, type ValidationTargets } from 'hono';
import { cors } from 'hono/cors';
import { HTTPException } from 'hono/http-exception';
import { logger } from 'hono/logger';
import { z } from 'zod';

import { createStaticRepository, type NetworkRepository } from './repository';

/**
 * Network data only changes when we redeploy, and Vercel's CDN cache is
 * scoped to a deployment, so responses can be cached hard at the edge.
 */
const CACHE_STATIC = 'public, max-age=300, s-maxage=86400, stale-while-revalidate=604800';

/** zod validation with a consistent 400 body. */
const validate = <Target extends keyof ValidationTargets, Schema extends z.ZodType>(target: Target, schema: Schema) =>
  zValidator(target, schema, (result, c) => {
    if (!result.success) {
      return c.json(
        { error: 'invalid-request', issues: result.error.issues.map((i) => ({ path: i.path, message: i.message })) },
        400,
      );
    }
  });

const networkParams = z.object({ networkId: z.string() });

const nearbyQuery = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  limit: z.coerce.number().int().min(1).max(20).default(5),
});

const routeQuery = z.object({
  from: z.string().min(1),
  to: z.string().min(1),
  mode: RouteModeSchema.default('fastest'),
});

export function createApp(repo: NetworkRepository = createStaticRepository()) {
  const getMap = async (networkId: string) => {
    const map = await repo.getMap(networkId);
    if (!map) throw new HTTPException(404, { message: `Unknown network "${networkId}"` });
    return map;
  };

  const app = new Hono()
    .use(logger())
    .use(cors({ origin: '*', allowMethods: ['GET', 'OPTIONS'] }))

    .get('/', (c) =>
      c.json({
        name: 'isorail-api',
        endpoints: [
          'GET /health',
          'GET /v1/networks',
          'GET /v1/networks/:networkId',
          'GET /v1/networks/:networkId/map',
          'GET /v1/networks/:networkId/stations',
          'GET /v1/networks/:networkId/stations/nearby?lat=&lng=&limit=',
          'GET /v1/networks/:networkId/stations/:stationId',
          'GET /v1/networks/:networkId/route?from=&to=&mode=fastest|least-interchanges',
        ],
      }),
    )

    .get('/health', (c) => c.json({ ok: true }))

    .get('/v1/networks', async (c) => {
      c.header('Cache-Control', CACHE_STATIC);
      return c.json({ networks: await repo.list() });
    })

    .get('/v1/networks/:networkId', validate('param', networkParams), async (c) => {
      const map = await getMap(c.req.valid('param').networkId);
      c.header('Cache-Control', CACHE_STATIC);
      return c.json(summarizeNetwork(map));
    })

    /** Everything needed to draw the network in 2D or 3D, in one payload. */
    .get('/v1/networks/:networkId/map', validate('param', networkParams), async (c) => {
      const map = await getMap(c.req.valid('param').networkId);
      c.header('Cache-Control', CACHE_STATIC);
      return c.json(map);
    })

    .get('/v1/networks/:networkId/stations', validate('param', networkParams), async (c) => {
      const map = await getMap(c.req.valid('param').networkId);
      c.header('Cache-Control', CACHE_STATIC);
      return c.json({ stations: map.stations });
    })

    .get(
      '/v1/networks/:networkId/stations/nearby',
      validate('param', networkParams),
      validate('query', nearbyQuery),
      async (c) => {
        const map = await getMap(c.req.valid('param').networkId);
        const { lat, lng, limit } = c.req.valid('query');
        return c.json({ stations: nearestStations(map.stations, { lat, lng }, limit) });
      },
    )

    .get(
      '/v1/networks/:networkId/stations/:stationId',
      validate('param', networkParams.extend({ stationId: z.string() })),
      async (c) => {
        const { networkId, stationId } = c.req.valid('param');
        const map = await getMap(networkId);
        const station = map.stations.find((s) => s.id === stationId);
        if (!station) throw new HTTPException(404, { message: `Unknown station "${stationId}"` });
        c.header('Cache-Control', CACHE_STATIC);
        return c.json(station);
      },
    )

    .get(
      '/v1/networks/:networkId/route',
      validate('param', networkParams),
      validate('query', routeQuery),
      async (c) => {
        const map = await getMap(c.req.valid('param').networkId);
        const { from, to, mode } = c.req.valid('query');
        try {
          const route = findRoute(map, from, to, mode);
          c.header('Cache-Control', CACHE_STATIC);
          return c.json(route);
        } catch (err) {
          if (err instanceof RouteError) {
            throw new HTTPException(err.code === 'unknown-station' ? 404 : 422, { message: err.message });
          }
          throw err;
        }
      },
    );

  app.notFound((c) => c.json({ error: 'not-found', message: `No route for ${c.req.method} ${c.req.path}` }, 404));
  app.onError((err, c) => {
    if (err instanceof HTTPException) {
      return c.json({ error: 'http-error', message: err.message }, err.status);
    }
    console.error(err);
    return c.json({ error: 'internal', message: 'Something went wrong' }, 500);
  });

  return app;
}

export type AppType = ReturnType<typeof createApp>;
