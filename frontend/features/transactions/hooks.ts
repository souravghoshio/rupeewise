import { keepPreviousData, useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query';

import { nextPage, refreshFinanceData } from '@/services/query-client';
import { transactionService } from '@/services/transaction-service';
import type { DateRange, TransactionFilters, TransactionInput } from '@/types/finance';

export function useTransactions(filters: TransactionFilters) {
  return useInfiniteQuery({
    queryKey: ['transactions', 'list', filters],
    queryFn: ({ pageParam }) => transactionService.list(filters, pageParam),
    ...nextPage,
    placeholderData: keepPreviousData,
  });
}

/** The newest few transactions between two dates. */
export function useRecentTransactions(range: DateRange, count: number) {
  return useQuery({
    queryKey: ['transactions', 'recent', range, count],
    queryFn: () => transactionService.list(range, 1, count),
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

/** The account to start a new entry with. */
export function useSuggestedAccount() {
  return useQuery({
    queryKey: ['transactions', 'suggested-account'],
    queryFn: transactionService.suggestAccount,
  });
}

export function useDeleteTransaction(id: string) {
  return useMutation({
    mutationFn: () => transactionService.remove(id),
    onSuccess: refreshFinanceData,
  });
}
