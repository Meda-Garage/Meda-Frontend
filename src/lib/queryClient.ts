import { QueryClient } from '@tanstack/react-query';
import { ApiClientError } from '@/lib/api-error';

/** Retry once, and only when trying again can help (no response, or a 5xx). */
const shouldRetry = (failureCount: number, error: unknown) =>
  failureCount < 1 &&
  (!(error instanceof ApiClientError) || error.status === 0 || error.status >= 500);

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        retry: shouldRetry,
        refetchOnWindowFocus: false,
      },
      mutations: {
        // Writes are never retried automatically. A retry must reuse the same
        // Idempotency-Key (docs/05-api-spec.md 5.1.3), so the screen decides.
        retry: false,
      },
    },
  });
}

export const queryClient = createQueryClient();
