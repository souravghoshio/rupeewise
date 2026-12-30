import { QueryClient } from '@tanstack/react-query';

import type { Page } from '@/types/finance';

export const queryClient = new QueryClient({
  defaultOptions: {
    // The data is on the phone: it works without internet and changes only when the app saves.
    queries: { staleTime: Infinity, retry: false, networkMode: 'always' },
    mutations: { networkMode: 'always' },
  },
});

/**
 * One saved change can move balances, lists and names at the same time, so everything about
 * money is refreshed together. Only what is on screen is read again straight away.
 */
export function refreshFinanceData() {
  for (const key of ['accounts', 'categories', 'transactions', 'transfers', 'analytics', 'backup']) {
    void queryClient.invalidateQueries({ queryKey: [key] });
  }
}

/** Page settings shared by every endless list. */
export const nextPage = {
  initialPageParam: 1,
  getNextPageParam: (last: Page<unknown>) =>
    last.page * last.page_size < last.total ? last.page + 1 : undefined,
};
