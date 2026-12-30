import { useMutation, useQuery } from '@tanstack/react-query';

import { accountService } from '@/services/account-service';
import { refreshFinanceData } from '@/services/query-client';
import type { AccountInput } from '@/types/finance';

export function useAccounts() {
  return useQuery({ queryKey: ['accounts'], queryFn: accountService.list });
}

export function useAccount(id: string) {
  return useQuery({ queryKey: ['accounts', id], queryFn: () => accountService.get(id) });
}

/** Creates an account, or changes the one with the given id. */
export function useSaveAccount(id?: string) {
  return useMutation({
    mutationFn: (input: AccountInput) =>
      id ? accountService.update(id, input) : accountService.create(input),
    onSuccess: refreshFinanceData,
  });
}

export function useArchiveAccount(id: string) {
  return useMutation({
    mutationFn: (archive: boolean) => accountService.update(id, { is_active: !archive }),
    onSuccess: refreshFinanceData,
  });
}

export function useDeleteAccount(id: string) {
  return useMutation({
    mutationFn: () => accountService.remove(id),
    onSuccess: refreshFinanceData,
  });
}
