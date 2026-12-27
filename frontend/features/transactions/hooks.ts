import { keepPreviousData, useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query';

import { nextPage, refreshFinanceData } from '@/services/query-client';
import {
  transactionService,
  type TransactionFilters,
  type TransactionInput,
} from '@/services/transaction-service';

export function useTransactions(filters: TransactionFilters) {
  return useInfiniteQuery({
    queryKey: ['transactions', 'list', filters],
    queryFn: ({ pageParam }) => transactionService.list(filters, pageParam),
    ...nextPage,
    placeholderData: keepPreviousData,
  });
}

export function useTransaction(id: string) {
  return useQuery({
    queryKey: ['transactions', 'detail', id],
    queryFn: () => transactionService.get(id),
  });
}

/** Creates a transaction, or changes the one with the given id. */
export function useSaveTransaction(id?: string) {
  return useMutation({
    mutationFn: (input: TransactionInput) =>
      id ? transactionService.update(id, input) : transactionService.create(input),
    onSuccess: refreshFinanceData,
  });
}

export function useDeleteTransaction(id: string) {
  return useMutation({
    mutationFn: () => transactionService.remove(id),
    onSuccess: refreshFinanceData,
  });
}
