import { useMutation } from '@tanstack/react-query';

import { getBillPhoto, type BillPhoto, type PhotoSource } from '@/features/receipts/photo';
import { refreshFinanceData } from '@/services/query-client';
import { receiptService } from '@/services/receipt-service';
import type { TransactionInput } from '@/services/transaction-service';

/** Takes one photo of a bill, or picks one, and has it read. */
export function useBillScan() {
  const read = useMutation({
    mutationFn: (photo: BillPhoto) => receiptService.upload(photo.base64),
  });
  const pick = useMutation({
    mutationFn: (source: PhotoSource) => getBillPhoto(source),
    onSuccess: (photo) => {
      if (photo) read.mutate(photo);
    },
  });
  return {
    photo: read.variables,
    receipt: read.data,
    isReading: read.isPending,
    error: pick.error ?? read.error,
    pick: (source: PhotoSource) => pick.mutate(source),
    retry: () => {
      pick.reset();
      if (read.variables) read.mutate(read.variables);
    },
    startOver: () => {
      pick.reset();
      read.reset();
    },
  };
}

export function useConfirmReceipt(id: string) {
  return useMutation({
    mutationFn: (input: TransactionInput) => receiptService.confirm(id, input),
    onSuccess: refreshFinanceData,
  });
}
