import { QueryClient } from '@tanstack/react-query';

import { ApiError } from '@/services/api-client';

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
