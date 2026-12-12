import type { MigrationManifest } from 'redux-persist';

/**
 * Bump when a persisted slice changes shape, and add `migrations[newVersion]`
 * that turns the previous shape into the new one (with a test).
 */
export const PERSIST_VERSION = 1;

export const migrations: MigrationManifest = {
  // Version 1 is the first persisted shape; nothing to migrate from.
  1: (state) => state,
};
