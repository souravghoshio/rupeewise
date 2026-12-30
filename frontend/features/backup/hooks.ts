import { useMutation, useQuery } from '@tanstack/react-query';

import { backupService } from '@/services/backup-service';
import { queryClient } from '@/services/query-client';

const statusKey = ['backup'];

export function useBackupStatus() {
  return useQuery({ queryKey: statusKey, queryFn: backupService.status });
}

export function useSaveBackup() {
  return useMutation({
    mutationFn: backupService.save,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: statusKey }),
  });
}

export function useChooseBackup() {
  return useMutation({ mutationFn: backupService.choose });
}

export function useRestoreBackup() {
  return useMutation({
    mutationFn: backupService.restore,
    // Everything on every screen may be different now.
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

export function useExportCsv() {
  return useMutation({ mutationFn: backupService.exportCsv });
}
