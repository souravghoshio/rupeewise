import { apiRequest } from '@/services/api-client';
import type { TransactionInput } from '@/services/transaction-service';
import type { Transaction } from '@/types/finance';
import type { Receipt } from '@/types/receipt';

// The API waits for the AI provider, which can take most of a minute when it is busy.
const READING_TIMEOUT_MS = 75_000;

export const receiptService = {
  /** Reads a bill without saving any expense. The image is base64. */
  upload: (image: string) =>
    apiRequest<Receipt>('/receipts/upload', {
      method: 'POST',
      body: { image },
      timeoutMs: READING_TIMEOUT_MS,
    }),
  /** Saves the checked details as an expense. */
  confirm: (id: string, { type: _, ...details }: TransactionInput) =>
    apiRequest<Transaction>(`/receipts/${id}/confirm`, { method: 'POST', body: details }),
};
