import { useMutation, useQuery } from '@tanstack/react-query';

import { profileService } from '@/services/profile-service';
import { queryClient } from '@/services/query-client';

const profileKey = ['profile'];

/** The data is null until the app has been set up on this phone. */
export function useProfile() {
  return useQuery({ queryKey: profileKey, queryFn: profileService.get });
}

export function useSaveProfile() {
  return useMutation({
    mutationFn: profileService.save,
    onSuccess: (profile) => queryClient.setQueryData(profileKey, profile),
  });
}
