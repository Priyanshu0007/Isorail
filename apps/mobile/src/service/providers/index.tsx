import { BottomSheetProvider } from '@swmansion/react-native-bottom-sheet';
import type { ReactNode } from 'react';
import { Provider as ReduxProvider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';

import { DependenciesProvider } from '../di';
import { QueryProvider } from '../query';
import { persistor, store } from '../redux';

/**
 * The app's provider tree, outermost first. `src/app/_layout.tsx` wraps the
 * navigator in it; `test/utils/renderWithProviders.tsx` mirrors it for tests.
 *
 * PersistGate holds rendering until Redux is rehydrated from MMKV (sync on
 * native, so effectively instant), which keeps persisted preferences from flashing.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <DependenciesProvider>
      <ReduxProvider store={store}>
        <PersistGate persistor={persistor}>
          <QueryProvider>
            <BottomSheetProvider>{children}</BottomSheetProvider>
          </QueryProvider>
        </PersistGate>
      </ReduxProvider>
    </DependenciesProvider>
  );
}
