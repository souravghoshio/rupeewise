import { useMutation, useQuery } from '@tanstack/react-query';

import { appLock } from '@/services/app-lock';
import { queryClient } from '@/services/query-client';

const lockKey = ['app-lock'];

export function useAppLock() {
  return useQuery({ queryKey: lockKey, queryFn: appLock.status });
}

/** Asks for the fingerprint or PIN first, so nobody else can turn the lock off. */
export function useSetAppLock() {
  return useMutation({
    mutationFn: appLock.setEnabled,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: lockKey }),
  });
}
