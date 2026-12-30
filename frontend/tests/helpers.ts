import { vi } from 'vitest';

import type { AccountInput, Category, EntryType, TransactionInput } from '@/types/finance';

/** A phone with a new, empty RupeeWise. Each call gives another one. */
export async function newPhone() {
  vi.resetModules();
  const { accountService } = await import('@/services/account-service');
  const { analyticsService } = await import('@/services/analytics-service');
  const { backupService, parseBackup } = await import('@/services/backup-service');
  const { categoryService } = await import('@/services/category-service');
  const { profileService } = await import('@/services/profile-service');
  const { receiptService, scannerKey } = await import('@/services/receipt-service');
  const { transactionService } = await import('@/services/transaction-service');
  const { transferService } = await import('@/services/transfer-service');
  const { getDb, write } = await import('@/database/connection');
  const { secretStorage } = await import('@/services/secret-storage');
  const { files } = await import('./fakes/text-files');

  const categories = await categoryService.list();
  const category = (name: string, type: EntryType = 'EXPENSE'): Category =>
    categories.find((item) => item.name === name && item.type === type)!;

  const account = (input: Partial<AccountInput> = {}) =>
    accountService.create({
      name: 'Cash', type: 'CASH', bank_name: null, opening_balance: '0', ...input,
    });

  const entry = (
    account_id: string,
    amount: string,
    categoryName = 'Groceries',
    input: Partial<TransactionInput> = {},
  ) =>
    transactionService.create({
      type: 'EXPENSE',
      amount,
      account_id,
      category_id: category(categoryName, input.type).id,
      occurred_on: '2026-01-15',
      description: null,
      merchant: null,
      ...input,
    });

  const transfer = (from: string, to: string, amount: string, occurred_on = '2026-01-20') =>
    transferService.create({
      from_account_id: from, to_account_id: to, amount, occurred_on, description: null,
    });

  return {
    accountService, analyticsService, backupService, parseBackup, categoryService, profileService,
    receiptService, scannerKey, transactionService, transferService, getDb, write, secretStorage,
    files, category, account, entry, transfer,
    balance: async (id: string) => (await accountService.get(id)).balance,
  };
}

export type Phone = Awaited<ReturnType<typeof newPhone>>;
