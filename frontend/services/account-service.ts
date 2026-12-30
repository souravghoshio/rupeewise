import { randomUUID } from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import { getDb, write } from '@/database/connection';
import { accountRepository, type AccountValues } from '@/repositories/account-repository';
import type { Account, AccountInput, AccountType } from '@/types/finance';
import { AppError, invalidField, notFound } from '@/utils/app-error';

export const needsBankName = (type: AccountType) => type === 'SAVINGS' || type === 'CURRENT';

async function find(db: SQLiteDatabase, id: string): Promise<Account> {
  const account = await accountRepository.get(db, id);
  if (!account) throw notFound('Account');
  return account;
}

function check(values: AccountValues) {
  if (needsBankName(values.type) && !values.bank_name) {
    throw invalidField('bank_name', 'Enter the bank name');
  }
}

/** For a new entry. `field` is the input to blame if the account is archived. */
export async function requireOpenAccount(db: SQLiteDatabase, id: string, field: string) {
  if (!(await find(db, id)).is_active) throw invalidField(field, 'This account is archived');
}

export const accountService = {
  list: async () => accountRepository.list(await getDb()),

  get: async (id: string) => find(await getDb(), id),

  create: (input: AccountInput) =>
    write(async (db) => {
      const id = randomUUID();
      const values = { ...input, is_active: true };
      check(values);
      await accountRepository.insert(db, id, values, new Date().toISOString());
      return find(db, id);
    }),

  update: (id: string, changes: Partial<AccountValues>) =>
    write(async (db) => {
      const values = { ...(await find(db, id)), ...changes };
      check(values);
      await accountRepository.update(db, id, values, new Date().toISOString());
      return find(db, id);
    }),

  remove: (id: string) =>
    write(async (db) => {
      await find(db, id);
      if (await accountRepository.hasMovements(db, id)) {
        throw new AppError(
          'account_in_use',
          'This account has transactions or transfers. Archive it instead.',
        );
      }
      await accountRepository.remove(db, id);
    }),
};
