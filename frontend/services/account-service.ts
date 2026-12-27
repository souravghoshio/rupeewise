import { apiRequest } from '@/services/api-client';
import type { Account, AccountType, Money } from '@/types/finance';

export type AccountInput = {
  name: string;
  bank_name: string | null;
  type: AccountType;
  opening_balance: Money;
};

export const accountService = {
  list: () => apiRequest<Account[]>('/accounts'),
  get: (id: string) => apiRequest<Account>(`/accounts/${id}`),
  create: (input: AccountInput) =>
    apiRequest<Account>('/accounts', { method: 'POST', body: input }),
  update: (id: string, changes: Partial<AccountInput & { is_active: boolean }>) =>
    apiRequest<Account>(`/accounts/${id}`, { method: 'PATCH', body: changes }),
  remove: (id: string) => apiRequest<void>(`/accounts/${id}`, { method: 'DELETE' }),
};
