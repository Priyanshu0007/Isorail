import { api, ApiError, configureApiAuth } from '@/service/api';

import { fakeApi } from '../../../../test/utils/fakeAdapter';

describe('api client', () => {
  let fake: ReturnType<typeof fakeApi>;
  afterEach(() => fake.restore());

  it('resolves with the response body', async () => {
    fake = fakeApi((config) => (config.url === '/v1/networks' ? { status: 200, data: { networks: [] } } : undefined));
    await expect(api.get('/v1/networks')).resolves.toEqual({ networks: [] });
  });

  it('sends params and passes the base URL', async () => {
    fake = fakeApi(() => ({ status: 200, data: {} }));
    await api.get('/v1/route', { params: { from: 'a', to: 'b' } });
    expect(fake.requests[0]?.params).toEqual({ from: 'a', to: 'b' });
    expect(fake.requests[0]?.baseURL).toMatch(/^https?:\/\//);
  });

  it('turns an error response into an http ApiError with the server message and code', async () => {
    fake = fakeApi(() => ({ status: 404, data: { error: 'not-found', message: 'Unknown network "x"' } }));
    const error = await api.get('/v1/networks/x').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ kind: 'http', status: 404, code: 'not-found', message: 'Unknown network "x"' });
    expect((error as ApiError).isRetryable).toBe(false);
  });

  it('marks 5xx as retryable', async () => {
    fake = fakeApi(() => ({ status: 503, data: 'down' }));
    const error = (await api.get('/x').catch((e: unknown) => e)) as ApiError;
    expect(error).toMatchObject({ kind: 'http', status: 503, message: 'Request failed (503)' });
    expect(error.isRetryable).toBe(true);
  });

  it('maps a missing response to a network error', async () => {
    fake = fakeApi(() => ({ networkError: true }));
    await expect(api.get('/x')).rejects.toMatchObject({ kind: 'network' });
  });

  it('maps a timeout', async () => {
    fake = fakeApi(() => ({ timeout: true }));
    await expect(api.get('/x')).rejects.toMatchObject({ kind: 'timeout' });
  });

  it('maps an aborted request to cancelled', async () => {
    fake = fakeApi(() => ({ status: 200, data: {} }));
    const controller = new AbortController();
    controller.abort();
    await expect(api.get('/x', { signal: controller.signal })).rejects.toMatchObject({ kind: 'cancelled' });
  });
});

describe('configureApiAuth', () => {
  let fake: ReturnType<typeof fakeApi>;
  afterEach(() => {
    fake.restore();
    configureApiAuth(null);
  });

  it('adds the bearer token and reports 401s', async () => {
    const onUnauthorized = jest.fn();
    configureApiAuth({ getAccessToken: () => 'secret', onUnauthorized });
    fake = fakeApi(() => ({ status: 401, data: { error: 'unauthorized', message: 'Sign in again' } }));

    await expect(api.get('/me')).rejects.toMatchObject({ status: 401 });
    expect(fake.requests[0]?.headers.Authorization).toBe('Bearer secret');
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('sends no Authorization header when signed out', async () => {
    configureApiAuth({ getAccessToken: () => null });
    fake = fakeApi(() => ({ status: 200, data: {} }));
    await api.get('/x');
    expect(fake.requests[0]?.headers.Authorization).toBeUndefined();
  });
});
