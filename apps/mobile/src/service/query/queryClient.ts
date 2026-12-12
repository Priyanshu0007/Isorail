import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';

import { toApiError } from '../api';
import { logger as rootLogger, type Logger } from '../logger';

const MAX_RETRIES = 2;

/**
 * Every failed query and mutation is logged here, so screens don't log them again.
 * Queries retry only errors worth retrying (no answer, or a 5xx); mutations never retry.
 */
export function createQueryClient({ logger = rootLogger }: { logger?: Logger } = {}) {
  const log = logger.child('query');
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        const apiError = toApiError(error);
        if (apiError.kind === 'cancelled') return;
        log.warn('query failed', {
          queryKey: query.queryKey,
          kind: apiError.kind,
          status: apiError.status,
          message: apiError.message,
        });
      },
    }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => {
        const apiError = toApiError(error);
        log.error('mutation failed', {
          mutationKey: mutation.options.mutationKey,
          kind: apiError.kind,
          status: apiError.status,
          message: apiError.message,
        });
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        retry: (failureCount, error) => failureCount < MAX_RETRIES && toApiError(error).isRetryable,
      },
      mutations: {
        retry: false,
      },
    },
  });
}

export const queryClient = createQueryClient();
