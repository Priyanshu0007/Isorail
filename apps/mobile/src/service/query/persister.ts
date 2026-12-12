import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';

import { queryPersistStorage } from '../storage';
import { queryClient } from './queryClient';

/** Saves `withCache('persist')` queries to MMKV (MMKV is sync; the persister accepts that). */
export const queryPersister = createAsyncStoragePersister({
  storage: queryPersistStorage,
  key: 'isorail.query-cache',
  throttleTime: 1000,
});

/** On logout: drop every cached response, in memory and in MMKV. */
export async function clearQueryCache() {
  queryClient.clear();
  await queryPersister.removeClient();
}
