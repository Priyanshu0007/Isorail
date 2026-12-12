import { BottomSheetProvider } from '@swmansion/react-native-bottom-sheet';
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { render, type RenderOptions } from '@testing-library/react-native';
import type { ReactElement, ReactNode } from 'react';
import { Provider as ReduxProvider } from 'react-redux';

import { createDependencies, DependenciesProvider, type AppDependencies } from '@/service/di';
import { createQueryClient } from '@/service/query/queryClient';
import { createTestStore } from '@/service/redux/middleware';
import type { RootState } from '@/service/redux/rootReducer';

type Options = Omit<RenderOptions, 'wrapper'> & {
  preloadedState?: Partial<RootState>;
  /** Replace services, e.g. `{ haptics: fakeHaptics }`. */
  dependencies?: Partial<AppDependencies>;
  queryClient?: QueryClient;
};

const testQueryClients = new Set<QueryClient>();

/**
 * Clears every QueryClient a test created. A cleared query drops its gc timer, which
 * otherwise (7 days for `withCache('persist')`) keeps Jest from exiting. Run after unmount.
 */
export function clearTestQueryClients() {
  for (const client of testQueryClients) client.clear();
  testQueryClients.clear();
}

/** A QueryClient for tests: no retries, so errors show immediately. */
export function createTestQueryClient() {
  const client = createQueryClient();
  testQueryClients.add(client);
  client.setDefaultOptions({
    queries: { ...client.getDefaultOptions().queries, retry: false, gcTime: Infinity },
    mutations: { retry: false },
  });
  return client;
}

/**
 * Renders `ui` inside the same providers as `AppProviders` (without persistence),
 * each test getting a fresh store and QueryClient.
 */
export async function renderWithProviders(ui: ReactElement, options: Options = {}) {
  const { preloadedState, dependencies, queryClient = createTestQueryClient(), ...renderOptions } = options;
  const deps = createDependencies(dependencies);
  const store = createTestStore(preloadedState, deps);

  const Wrapper = ({ children }: { children: ReactNode }) => (
    <DependenciesProvider value={deps}>
      <ReduxProvider store={store}>
        <QueryClientProvider client={queryClient}>
          <BottomSheetProvider>{children}</BottomSheetProvider>
        </QueryClientProvider>
      </ReduxProvider>
    </DependenciesProvider>
  );

  const result = await render(ui, { wrapper: Wrapper, ...renderOptions });
  return { ...result, store, queryClient, dependencies: deps };
}
