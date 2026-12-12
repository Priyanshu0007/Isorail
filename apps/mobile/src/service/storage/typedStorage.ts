import type { KeyValueStorage } from './createStorage';

/** Typed helpers over a key-value store. Reads return `undefined` when a key is missing or holds another type. */
export interface AppStorage {
  getString(key: string): string | undefined;
  setString(key: string, value: string): void;
  getNumber(key: string): number | undefined;
  setNumber(key: string, value: number): void;
  getBoolean(key: string): boolean | undefined;
  setBoolean(key: string, value: boolean): void;
  /** JSON-decoded value, or `undefined` when missing or unreadable. Not validated: check the shape if it matters. */
  getObject<T>(key: string): T | undefined;
  setObject<T>(key: string, value: T): void;
  contains(key: string): boolean;
  remove(key: string): void;
  keys(): string[];
  clearAll(): void;
}

export function createTypedStorage(kv: KeyValueStorage): AppStorage {
  return {
    getString: (key) => kv.getString(key),
    setString: (key, value) => kv.set(key, value),
    getNumber: (key) => kv.getNumber(key),
    setNumber: (key, value) => kv.set(key, value),
    getBoolean: (key) => kv.getBoolean(key),
    setBoolean: (key, value) => kv.set(key, value),
    getObject: <T>(key: string) => {
      const raw = kv.getString(key);
      if (raw === undefined) return undefined;
      try {
        return JSON.parse(raw) as T;
      } catch {
        return undefined;
      }
    },
    setObject: (key, value) => kv.set(key, JSON.stringify(value)),
    contains: (key) => kv.contains(key),
    remove: (key) => {
      kv.remove(key);
    },
    keys: () => kv.getAllKeys(),
    clearAll: () => kv.clearAll(),
  };
}
