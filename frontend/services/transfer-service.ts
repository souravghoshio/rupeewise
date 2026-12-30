import { randomUUID } from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import { getDb, write } from '@/database/connection';
import { transferRepository } from '@/repositories/transfer-repository';
import { requireOpenAccount } from '@/services/account-service';
import type { Page, Transfer, TransferInput } from '@/types/finance';
import { invalidField, notFound } from '@/utils/app-error';

const PAGE_SIZE = 30;

async function find(db: SQLiteDatabase, id: string): Promise<Transfer> {
  const transfer = await transferRepository.get(db, id);
  if (!transfer) throw notFound('Transfer');
  return transfer;
}

export const transferService = {
  async list({ account_id }: { account_id?: string }, page: number): Promise<Page<Transfer>> {
    const offset = (page - 1) * PAGE_SIZE;
    const found = await transferRepository.search(
      await getDb(),
      account_id ?? null,
      PAGE_SIZE,
      offset,
    );
    return { ...found, page, page_size: PAGE_SIZE };
  },

  create: (input: TransferInput) =>
    write(async (db) => {
      if (input.from_account_id === input.to_account_id) {
        throw invalidField('to_account_id', 'Choose a different account');
      }
      await requireOpenAccount(db, input.from_account_id, 'from_account_id');
      await requireOpenAccount(db, input.to_account_id, 'to_account_id');
      const id = randomUUID();
      await transferRepository.insert(db, id, input, new Date().toISOString());
      return find(db, id);
    }),

  remove: (id: string) =>
    write(async (db) => {
      await find(db, id);
      await transferRepository.remove(db, id);
    }),
};
