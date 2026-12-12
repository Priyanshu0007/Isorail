import '@tanstack/react-query';

import type { ApiError } from '../api';

declare module '@tanstack/react-query' {
  interface Register {
    /** Every query and mutation error is an `ApiError` (the api layer and `parseResponse` guarantee it). */
    defaultError: ApiError;
    queryMeta: { persist?: boolean };
  }
}
