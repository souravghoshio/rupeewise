import { useInfiniteQuery, useMutation } from '@tanstack/react-query';

import { nextPage, refreshFinanceData } from '@/services/query-client';
import { transferService, type TransferInput } from '@/services/transfer-service';

export function useTransfers(filters: { account_id?: string } = {}) {
  return useInfiniteQuery({
    queryKey: ['transfers', filters],
    queryFn: ({ pageParam }) => transferService.list(filters, pageParam),
    ...nextPage,
  });
}

export function useCreateTransfer() {
  return useMutation({
    mutationFn: (input: TransferInput) => transferService.create(input),
    onSuccess: refreshFinanceData,
  });
}
