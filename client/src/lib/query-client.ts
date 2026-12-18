// The app's TanStack Query client: data stays fresh for 5 minutes; only network and server errors
// are retried (once). A 4xx won't change by asking again.
import { QueryClient } from '@tanstack/react-query';

import { ApiError } from './api';

export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= 1) return false;
  return !(error instanceof ApiError) || error.status === 0 || error.status >= 500;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5 * 60 * 1000,
        retry: shouldRetry,
      },
    },
  });
}
