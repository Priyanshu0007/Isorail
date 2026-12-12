import type { Storage as ReduxPersistStorage } from 'redux-persist';

import { createStorage, type KeyValueStorage } from '../createStorage';
import { createTypedStorage } from '../typedStorage';

/**
 * Plain (unencrypted) MMKV instances. One per purpose, so each can be cleared
 * on its own. Never put tokens or secrets here.
 */
const staticKV = createStorage('isorail.static');
const reduxKV = createStorage('isorail.redux');
const queryKV = createStorage('isorail.query');

/** App key-value data. Screen code reaches it as `useDependencies().storage`. */
export const staticStorage = createTypedStorage(staticKV);

/** redux-persist engine (async API over sync MMKV). Used only by `src/service/redux/store.ts`. */
export const reduxPersistStorage: ReduxPersistStorage = {
  getItem: (key: string) => Promise.resolve(reduxKV.getString(key) ?? null),
  setItem: (key: string, value: string) => Promise.resolve(reduxKV.set(key, value)),
  removeItem: (key: string) => Promise.resolve(void reduxKV.remove(key)),
};

/** TanStack Query persister engine (sync). Used only by `src/service/query/persister.ts`. */
export const queryPersistStorage = {
  getItem: (key: string) => queryKV.getString(key) ?? null,
  setItem: (key: string, value: string) => queryKV.set(key, value),
  removeItem: (key: string) => void queryKV.remove(key),
};

/** Wipes every static instance, e.g. on sign-out. */
export const clearStaticStorage = () => {
  for (const kv of [staticKV, reduxKV, queryKV] satisfies KeyValueStorage[]) kv.clearAll();
};
