import { isApiError } from '@/service/api';

export type DescribedError = { title: string; message: string };

/** Turns any error into words for `ErrorState` and inline error messages. */
export function describeError(error: unknown): DescribedError {
  if (!isApiError(error)) {
    return { title: 'Something went wrong', message: 'Please try again.' };
  }
  switch (error.kind) {
    case 'network':
      return { title: "You're offline", message: "Can't reach the server. Check your connection and try again." };
    case 'timeout':
      return { title: 'Taking too long', message: 'The server took too long to respond. Please try again.' };
    case 'parse':
      return { title: 'Something went wrong', message: 'We got an answer we did not understand. Please try again later.' };
    case 'cancelled':
      return { title: 'Cancelled', message: 'The request was cancelled.' };
    case 'http':
      if (error.status !== undefined && error.status >= 500) {
        return { title: 'Server problem', message: 'Something went wrong on our side. Please try again.' };
      }
      // 4xx: the server's message says what was wrong (e.g. "Unknown station").
      return { title: "Couldn't do that", message: error.message };
    default:
      return { title: 'Something went wrong', message: error.message || 'Please try again.' };
  }
}
