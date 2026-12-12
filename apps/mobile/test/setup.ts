/* Global test setup: native-module mocks, a silent logger, and query cleanup. */
import { cleanup } from '@testing-library/react-native';

import { setLogSink } from '@/service/logger';

import { clearTestQueryClients } from './utils/renderWithProviders';

// MMKV switches to its in-memory mock under Jest; only Nitro's import-time native lookup needs faking.
jest.mock('react-native-nitro-modules', () => ({
  NitroModules: {
    createHybridObject: (name: string) => {
      throw new Error(`Nitro HybridObject "${name}" is not available in Jest`);
    },
  },
}));
jest.mock('react-native-pulsar', () => require('react-native-pulsar/jest-mock'));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

// Tests that assert on logs install their own sink (and restore it in afterEach).
setLogSink(() => {});

afterEach(async () => {
  // Unmount first, so no observer re-schedules garbage collection after the clear.
  await cleanup();
  clearTestQueryClients();
});
