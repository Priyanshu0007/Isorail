import { createContext, use, type ReactNode } from 'react';

import { api, type ApiClient } from '../api';
import { haptics, type Haptics } from '../haptics';
import { logger, type Logger } from '../logger';
import { staticStorage, type AppStorage } from '../storage';

/**
 * App-wide services. Components and hooks get them from `useDependencies()`,
 * thunks from `extra`. Tests swap any of them through `createDependencies`.
 */
export interface AppDependencies {
  api: ApiClient;
  storage: AppStorage;
  logger: Logger;
  haptics: Haptics;
}

/** The composition root: the real instances. */
export const appDependencies: AppDependencies = {
  api,
  storage: staticStorage,
  logger,
  haptics,
};

export const createDependencies = (overrides: Partial<AppDependencies> = {}): AppDependencies => ({
  ...appDependencies,
  ...overrides,
});

const DependenciesContext = createContext<AppDependencies>(appDependencies);

export function DependenciesProvider({
  value = appDependencies,
  children,
}: {
  value?: AppDependencies;
  children: ReactNode;
}) {
  return <DependenciesContext value={value}>{children}</DependenciesContext>;
}

export const useDependencies = () => use(DependenciesContext);
