import type { Query } from '@tanstack/react-query';

type PersistCandidate = Pick<Query, 'meta'> & { state: Pick<Query['state'], 'status'> };

/** Bump when a persisted response shape or query key changes: the saved cache is then dropped. */
export const PERSIST_BUSTER = '1';

/** Persisted queries older than this are discarded on restore. */
export const PERSIST_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * - `none`: never kept once unused, refetched every time
 * - `memory`: kept in memory for `gcTime` (the default)
 * - `persist`: also written to MMKV, so it survives restarts
 */
export type CacheMode = 'none' | 'memory' | 'persist';

/** Spread into every `queryOptions`: `...withCache('persist')`. */
export function withCache(mode: CacheMode) {
  switch (mode) {
    case 'none':
      return { gcTime: 0, staleTime: 0, meta: { persist: false } };
    case 'memory':
      return { meta: { persist: false } };
    case 'persist':
      // A persisted query must outlive its saved copy in memory, or it is
      // garbage-collected (and dropped from MMKV) before it can be restored.
      return { gcTime: PERSIST_MAX_AGE_MS, meta: { persist: true } };
  }
}

/** Only successful `persist` queries are written to MMKV. */
export const shouldPersistQuery = (query: PersistCandidate) =>
  query.state.status === 'success' && query.meta?.persist === true;
