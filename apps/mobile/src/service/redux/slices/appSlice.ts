import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

/** App-wide preferences. Persisted (see `whitelist` in `store.ts`). */
export type AppState = {
  hapticsEnabled: boolean;
};

export const initialAppState: AppState = {
  hapticsEnabled: true,
};

const appSlice = createSlice({
  name: 'app',
  initialState: initialAppState,
  reducers: {
    setHapticsEnabled(state, action: PayloadAction<boolean>) {
      state.hapticsEnabled = action.payload;
    },
  },
  selectors: {
    selectHapticsEnabled: (state) => state.hapticsEnabled,
  },
});

export const { setHapticsEnabled } = appSlice.actions;
export const { selectHapticsEnabled } = appSlice.selectors;
export const appReducer = appSlice.reducer;
export { appSlice };
