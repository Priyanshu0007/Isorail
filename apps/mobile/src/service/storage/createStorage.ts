import { createMMKV, type MMKV } from 'react-native-mmkv';
import { Platform } from 'react-native';

/** The part of MMKV the app uses. Every instance (real or in-memory) implements it. */
export type KeyValueStorage = Pick<
  MMKV,
  'set' | 'getString' | 'getNumber' | 'getBoolean' | 'contains' | 'remove' | 'getAllKeys' | 'clearAll'
>;

/** A Map-backed store with MMKV's API: for web static rendering (no `window`) and tests. */
export function createMemoryStorage(): KeyValueStorage {
  const values = new Map<string, string | number | boolean | ArrayBuffer>();
  const read = <T>(key: string, type: string) => {
    const value = values.get(key);
    return typeof value === type ? (value as T) : undefined;
  };
  return {
    set: (key, value) => void values.set(key, value),
    getString: (key) => read<string>(key, 'string'),
    getNumber: (key) => read<number>(key, 'number'),
    getBoolean: (key) => read<boolean>(key, 'boolean'),
    contains: (key) => values.has(key),
    remove: (key) => values.delete(key),
    getAllKeys: () => [...values.keys()],
    clearAll: () => values.clear(),
  };
}

/**
 * One MMKV instance per id. MMKV v4 runs on Nitro Modules on iOS/Android and
 * on `localStorage` on the web. Expo's static web export renders on Node, where
 * there is no `localStorage`, so that case gets an in-memory store.
 *
 * Create instances only in `src/service/storage`; everyone else uses them.
 */
export function createStorage(id: string): KeyValueStorage {
  if (Platform.OS === 'web' && typeof window === 'undefined') return createMemoryStorage();
  return createMMKV({ id });
}
