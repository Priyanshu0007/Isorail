import { configureStore } from '@reduxjs/toolkit';
import { FLUSH, PAUSE, PERSIST, PURGE, REGISTER, REHYDRATE } from 'redux-persist';

import { appDependencies, type AppDependencies } from '../di';
import { rootReducer, type RootState } from './rootReducer';

/** Default-middleware options shared by the app store and test stores. */
export const middlewareOptions = (dependencies: AppDependencies) => ({
  thunk: { extraArgument: dependencies },
  serializableCheck: { ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER] },
});

/** A store without persistence, for tests. Import from here, not from the `redux` barrel. */
export const createTestStore = (preloadedState?: Partial<RootState>, dependencies: AppDependencies = appDependencies) =>
  configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefaultMiddleware) => getDefaultMiddleware(middlewareOptions(dependencies)),
  });

export type AppStore = ReturnType<typeof createTestStore>;
export type AppDispatch = AppStore['dispatch'];
