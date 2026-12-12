import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { EmptyState } from '@/common/components/EmptyState';
import { ErrorState } from '@/common/components/ErrorState';
import { Loader } from '@/common/components/Loader';

type Props<T> = {
  query: UseQueryResult<T>;
  children: (data: T) => ReactNode;
  /** When it returns true, the empty state shows instead of `children`. */
  isEmpty?: (data: T) => boolean;
  empty?: { title: string; message?: string };
  loadingLabel?: string;
};

/**
 * Loading, error, empty and data states for one query.
 * Keeps showing data during a background refetch; shows the error (with retry)
 * only when there is no data to fall back on.
 */
export function QueryBoundary<T>({ query, children, isEmpty, empty, loadingLabel }: Props<T>) {
  if (query.data !== undefined) {
    if (isEmpty?.(query.data)) {
      return <EmptyState title={empty?.title ?? 'Nothing here yet'} message={empty?.message} />;
    }
    return children(query.data);
  }
  if (query.isError) {
    return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  }
  return <Loader label={loadingLabel} />;
}
