import { apiRequest } from '@/services/api-client';
import { queryString } from '@/services/query-string';
import type { IsoDate, Money, Page, Transfer } from '@/types/finance';

export type TransferInput = {
  from_account_id: string;
  to_account_id: string;
  amount: Money;
  occurred_on: IsoDate;
  description: string | null;
};

export const transferService = {
  list: (filters: { account_id?: string }, page: number) =>
    apiRequest<Page<Transfer>>(`/transfers${queryString({ ...filters, page })}`),
  create: (input: TransferInput) =>
    apiRequest<Transfer>('/transfers', { method: 'POST', body: input }),
};
