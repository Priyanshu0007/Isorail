import { QueryClient } from '@tanstack/react-query';

import { ApiError } from '@/service/api';
import { createQueryClient, PERSIST_MAX_AGE_MS, shouldPersistQuery, withCache } from '@/service/query';

describe('withCache', () => {
  it('maps each mode to gcTime and persist meta', () => {
    expect(withCache('none')).toMatchObject({ gcTime: 0, meta: { persist: false } });
    expect(withCache('memory')).toEqual({ meta: { persist: false } });
    expect(withCache('persist')).toEqual({ gcTime: PERSIST_MAX_AGE_MS, meta: { persist: true } });
  });
});

describe('shouldPersistQuery', () => {
  const client = new QueryClient();
  afterAll(() => client.clear());

  const queryFor = (key: string, mode: 'memory' | 'persist', data?: unknown) => {
    const query = client.getQueryCache().build(client, { queryKey: [key], ...withCache(mode) });
    if (data !== undefined) query.setData(data);
    return query;
  };

  it('persists only successful persist-mode queries', () => {
    expect(shouldPersistQuery(queryFor('a', 'persist', 1))).toBe(true);
    expect(shouldPersistQuery(queryFor('b', 'memory', 1))).toBe(false);
    expect(shouldPersistQuery(queryFor('c', 'persist'))).toBe(false);
  });
});

describe('createQueryClient retry policy', () => {
  const retry = createQueryClient().getDefaultOptions().queries?.retry as (n: number, e: unknown) => boolean;

  it('retries network failures and 5xx up to twice', () => {
    expect(retry(0, new ApiError('network', 'x'))).toBe(true);
    expect(retry(1, new ApiError('http', 'x', { status: 500 }))).toBe(true);
    expect(retry(2, new ApiError('network', 'x'))).toBe(false);
  });

  it('never retries 4xx or parse errors', () => {
    expect(retry(0, new ApiError('http', 'x', { status: 404 }))).toBe(false);
    expect(retry(0, new ApiError('parse', 'x'))).toBe(false);
  });

  it('never retries mutations', () => {
    expect(createQueryClient().getDefaultOptions().mutations?.retry).toBe(false);
  });
});
