import { combineSlices } from '@reduxjs/toolkit';

import { appSlice } from './slices/appSlice';

export const rootReducer = combineSlices(appSlice);

export type RootState = ReturnType<typeof rootReducer>;
