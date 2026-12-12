import { configureStore } from '@reduxjs/toolkit';
import { createMigrate, persistReducer, persistStore } from 'redux-persist';

import { appDependencies } from '../di';
import { reduxPersistStorage } from '../storage';
import { middlewareOptions } from './middleware';
import { migrations, PERSIST_VERSION } from './migrations';
import { rootReducer } from './rootReducer';

const persistedReducer = persistReducer(
  {
    key: 'root',
    version: PERSIST_VERSION,
    storage: reduxPersistStorage,
    /** Slices saved to MMKV. Everything else resets on launch. */
    whitelist: ['app'],
    migrate: createMigrate(migrations, { debug: false }),
  },
  rootReducer,
);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) => getDefaultMiddleware(middlewareOptions(appDependencies)),
});

export const persistor = persistStore(store);
