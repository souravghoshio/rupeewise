import { useMutation, useQuery } from '@tanstack/react-query';

import { authService } from '@/services/auth-service';
import { queryClient } from '@/services/query-client';
import { useSessionStore } from '@/store/session-store';
import type { AuthResponse } from '@/types/auth';

const currentUserKey = ['auth', 'me'];

async function startSession({ access_token, user }: AuthResponse) {
  // Never show one person's cached data to the next person who logs in.
  queryClient.clear();
  queryClient.setQueryData(currentUserKey, user);
  await useSessionStore.getState().start(access_token);
}

export function useLogin() {
  return useMutation({ mutationFn: authService.login, onSuccess: startSession });
}

export function useRegister() {
  return useMutation({ mutationFn: authService.register, onSuccess: startSession });
}

export function useCurrentUser() {
  return useQuery({ queryKey: currentUserKey, queryFn: authService.me });
}

export function useUpdateProfile() {
  return useMutation({
    mutationFn: authService.updateMe,
    onSuccess: (user) => queryClient.setQueryData(currentUserKey, user),
  });
}

export function useSignOut() {
  return async () => {
    await useSessionStore.getState().end();
    queryClient.clear();
  };
}
