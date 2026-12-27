import { QueryClient } from '@tanstack/react-query';

import { ApiError } from '@/services/api-client';
import type { Page } from '@/types/finance';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Retry connection trouble and server errors, never a request the API has refused.
      retry: (failures, error) =>
        failures < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
  },
});

/**
 * One saved change can move balances, lists and names at the same time, so everything about
 * money is refreshed together. Only what is on screen is fetched again straight away.
 */
export function refreshFinanceData() {
  for (const key of ['accounts', 'categories', 'transactions', 'transfers', 'analytics']) {
    void queryClient.invalidateQueries({ queryKey: [key] });
  }
}

/** Page settings shared by every endless list. */
export const nextPage = {
  initialPageParam: 1,
  getNextPageParam: (last: Page<unknown>) =>
    last.page * last.page_size < last.total ? last.page + 1 : undefined,
};
