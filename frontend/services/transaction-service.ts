import { randomUUID } from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import { getDb, write } from '@/database/connection';
import { accountRepository } from '@/repositories/account-repository';
import { transactionRepository } from '@/repositories/transaction-repository';
import { requireOpenAccount } from '@/services/account-service';
import { requireCategory } from '@/services/category-service';
import type { Page, Transaction, TransactionFilters, TransactionInput } from '@/types/finance';
import { notFound } from '@/utils/app-error';

const PAGE_SIZE = 30;

async function find(db: SQLiteDatabase, id: string): Promise<Transaction> {
  const transaction = await transactionRepository.get(db, id);
  if (!transaction) throw notFound('Transaction');
  return transaction;
}

/** Checks and adds an entry inside a write that may save more along with it. */
export async function addTransaction(
  db: SQLiteDatabase,
  input: TransactionInput,
): Promise<Transaction> {
  const id = randomUUID();
  await requireOpenAccount(db, input.account_id, 'account_id');
  await requireCategory(db, input.category_id, input.type);
  await transactionRepository.insert(db, id, input, new Date().toISOString());
  return find(db, id);
}

export const transactionService = {
  async list(
    filters: TransactionFilters,
    page: number,
    page_size = PAGE_SIZE,
  ): Promise<Page<Transaction>> {
    const db = await getDb();
    const offset = (page - 1) * page_size;
    return {
      ...(await transactionRepository.search(db, filters, page_size, offset)),
      page,
      page_size,
    };
  },

  get: async (id: string) => find(await getDb(), id),

  /** The account a new entry most likely uses, or '' to let the user choose. */
  async suggestAccount(): Promise<string> {
    const db = await getDb();
    const active = (await accountRepository.list(db)).filter((account) => account.is_active);
    if (active.length === 1) return active[0].id;
    return (await transactionRepository.lastAccountId(db)) ?? '';
  },

  create: (input: TransactionInput) => write((db) => addTransaction(db, input)),

  update: (id: string, input: TransactionInput) =>
    write(async (db) => {
      const { account_id } = await find(db, id);
      // An entry already on an archived account can still be corrected.
      if (input.account_id !== account_id) {
        await requireOpenAccount(db, input.account_id, 'account_id');
      }
      await requireCategory(db, input.category_id, input.type);
      await transactionRepository.update(db, id, input, new Date().toISOString());
      return find(db, id);
    }),

  /** Its bill, if it was scanned, goes too, so the same photo can be added again. */
  remove: (id: string) =>
    write(async (db) => {
      await find(db, id);
      await transactionRepository.remove(db, id);
    }),
};
