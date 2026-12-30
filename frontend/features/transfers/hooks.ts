import { useInfiniteQuery, useMutation } from '@tanstack/react-query';

import { nextPage, refreshFinanceData } from '@/services/query-client';
import { transferService } from '@/services/transfer-service';
import type { TransferInput } from '@/types/finance';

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

export function useDeleteTransfer(id: string) {
  return useMutation({
    mutationFn: () => transferService.remove(id),
    onSuccess: refreshFinanceData,
  });
}
