import { useMutation, useQuery } from '@tanstack/react-query';

import { queryClient } from '@/services/query-client';
import { scannerKey } from '@/services/receipt-service';

const hintKey = ['scanner-key'];
const refresh = () => queryClient.invalidateQueries({ queryKey: hintKey });

/** The last four characters of the saved Gemini key, or null without one. */
export function useScannerKey() {
  return useQuery({ queryKey: hintKey, queryFn: scannerKey.hint });
}

export function useSaveScannerKey() {
  return useMutation({ mutationFn: scannerKey.save, onSuccess: refresh });
}

export function useRemoveScannerKey() {
  return useMutation({ mutationFn: scannerKey.remove, onSuccess: refresh });
}
