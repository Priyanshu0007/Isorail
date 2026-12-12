import { createMigrate } from 'redux-persist';

import { createAppAsyncThunk } from '@/service/redux/hooks';
import { createTestStore } from '@/service/redux/middleware';
import { migrations, PERSIST_VERSION } from '@/service/redux/migrations';
import { initialAppState, selectHapticsEnabled, setHapticsEnabled } from '@/service/redux/slices/appSlice';
import { createDependencies } from '@/service/di';

describe('appSlice', () => {
  it('starts with haptics on and toggles them', () => {
    const store = createTestStore();
    expect(selectHapticsEnabled(store.getState())).toBe(true);
    store.dispatch(setHapticsEnabled(false));
    expect(selectHapticsEnabled(store.getState())).toBe(false);
  });

  it('accepts preloaded state', () => {
    const store = createTestStore({ app: { ...initialAppState, hapticsEnabled: false } });
    expect(selectHapticsEnabled(store.getState())).toBe(false);
  });
});

describe('thunks', () => {
  it('get services from extra', async () => {
    const info = jest.fn();
    const logger = { ...createDependencies().logger, info };
    const store = createTestStore(undefined, createDependencies({ logger }));
    const ping = createAppAsyncThunk('test/ping', (_: void, { extra }) => {
      extra.logger.info('ping');
      return 'pong';
    });

    await expect(store.dispatch(ping()).unwrap()).resolves.toBe('pong');
    expect(info).toHaveBeenCalledWith('ping');
  });
});

describe('persist migrations', () => {
  it('has an entry for the current version', () => {
    expect(migrations[PERSIST_VERSION]).toBeDefined();
  });

  it('carries version-1 state through unchanged', async () => {
    const migrate = createMigrate(migrations, { debug: false });
    const state = { app: { hapticsEnabled: false }, _persist: { version: 1, rehydrated: false } };
    await expect(migrate(state, PERSIST_VERSION)).resolves.toEqual(state);
  });
});
