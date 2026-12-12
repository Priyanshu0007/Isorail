// Importing this barrel creates the persisted app store. Tests import from
// `./hooks`, `./middleware` and `./slices/*` instead.
export { persistor, store } from './store';
export { createAppAsyncThunk, useAppDispatch, useAppSelector } from './hooks';
export type { AppDispatch, AppStore } from './middleware';
export type { RootState } from './rootReducer';
export * from './slices/appSlice';
