import { focusManager } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { useEffect, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';

import { PERSIST_BUSTER, PERSIST_MAX_AGE_MS, shouldPersistQuery } from './cachePolicy';
import { queryPersister } from './persister';
import { queryClient } from './queryClient';

/** React Native has no window focus events: refetch stale queries when the app comes to the foreground. */
function useAppStateFocus() {
  useEffect(() => {
    if (Platform.OS === 'web') return; // TanStack already listens to visibilitychange on the web.
    const subscription = AppState.addEventListener('change', (status) => {
      focusManager.setFocused(status === 'active');
    });
    return () => subscription.remove();
  }, []);
}

export function QueryProvider({ children }: { children: ReactNode }) {
  useAppStateFocus();
  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister: queryPersister,
        maxAge: PERSIST_MAX_AGE_MS,
        buster: PERSIST_BUSTER,
        dehydrateOptions: { shouldDehydrateQuery: shouldPersistQuery },
      }}>
      {children}
    </PersistQueryClientProvider>
  );
}
