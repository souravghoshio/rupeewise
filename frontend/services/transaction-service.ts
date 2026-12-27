import { apiRequest } from '@/services/api-client';
import { queryString } from '@/services/query-string';
import type { EntryType, IsoDate, Money, Page, Transaction } from '@/types/finance';

export type TransactionInput = {
  type: EntryType;
  amount: Money;
  account_id: string;
  category_id: string;
  occurred_on: IsoDate;
  description: string | null;
  merchant: string | null;
};

export type TransactionSort = 'newest' | 'oldest' | 'amount_high' | 'amount_low';

export type TransactionFilters = {
  search?: string;
  type?: EntryType;
  account_id?: string;
  category_id?: string;
  date_from?: IsoDate;
  date_to?: IsoDate;
  sort?: TransactionSort;
};

export const transactionService = {
  list: (filters: TransactionFilters, page: number, page_size?: number) =>
    apiRequest<Page<Transaction>>(`/transactions${queryString({ ...filters, page, page_size })}`),
  get: (id: string) => apiRequest<Transaction>(`/transactions/${id}`),
  create: (input: TransactionInput) =>
    apiRequest<Transaction>('/transactions', { method: 'POST', body: input }),
  update: (id: string, input: TransactionInput) =>
    apiRequest<Transaction>(`/transactions/${id}`, { method: 'PATCH', body: input }),
  remove: (id: string) => apiRequest<void>(`/transactions/${id}`, { method: 'DELETE' }),
};
