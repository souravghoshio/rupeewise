import type { SQLiteDatabase } from 'expo-sqlite';

import type { Account } from '@/types/finance';
import { fromPaise, toPaise } from '@/utils/money';

type AccountRow = Omit<Account, 'opening_balance' | 'balance' | 'is_active'> & {
  opening_balance: number;
  balance: number;
  is_active: number;
};

export type AccountValues = Pick<
  Account,
  'name' | 'bank_name' | 'type' | 'opening_balance' | 'is_active'
>;

/** The balance is never stored. It is always worked out from the opening balance and movements. */
const WITH_BALANCE = `
  SELECT a.id, a.name, a.bank_name, a.type, a.opening_balance, a.currency, a.is_active, a.created_at,
    a.opening_balance
    + coalesce((SELECT sum(CASE type WHEN 'INCOME' THEN amount ELSE -amount END)
        FROM transactions WHERE account_id = a.id), 0)
    + coalesce((SELECT sum(amount) FROM transfers WHERE to_account_id = a.id), 0)
    - coalesce((SELECT sum(amount) FROM transfers WHERE from_account_id = a.id), 0) AS balance
  FROM accounts a`;

const toAccount = (row: AccountRow): Account => ({
  ...row,
  opening_balance: fromPaise(row.opening_balance),
  balance: fromPaise(row.balance),
  is_active: row.is_active === 1,
});

export const accountRepository = {
  async list(db: SQLiteDatabase): Promise<Account[]> {
    const rows = await db.getAllAsync<AccountRow>(`${WITH_BALANCE} ORDER BY a.created_at, a.id`);
    return rows.map(toAccount);
  },

  async get(db: SQLiteDatabase, id: string): Promise<Account | null> {
    const row = await db.getFirstAsync<AccountRow>(`${WITH_BALANCE} WHERE a.id = ?`, id);
    return row && toAccount(row);
  },

  async insert(db: SQLiteDatabase, id: string, values: AccountValues, now: string) {
    await db.runAsync(
      `INSERT INTO accounts
         (id, name, bank_name, type, opening_balance, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      values.name,
      values.bank_name,
      values.type,
      toPaise(values.opening_balance),
      values.is_active ? 1 : 0,
      now,
      now,
    );
  },

  async update(db: SQLiteDatabase, id: string, values: AccountValues, now: string) {
    await db.runAsync(
      `UPDATE accounts
       SET name = ?, bank_name = ?, type = ?, opening_balance = ?, is_active = ?, updated_at = ?
       WHERE id = ?`,
      values.name,
      values.bank_name,
      values.type,
      toPaise(values.opening_balance),
      values.is_active ? 1 : 0,
      now,
      id,
    );
  },

  async hasMovements(db: SQLiteDatabase, id: string): Promise<boolean> {
    const row = await db.getFirstAsync(
      `SELECT 1 FROM transactions WHERE account_id = $id
       UNION ALL SELECT 1 FROM transfers WHERE from_account_id = $id OR to_account_id = $id
       LIMIT 1`,
      { $id: id },
    );
    return row !== null;
  },

  async remove(db: SQLiteDatabase, id: string) {
    await db.runAsync('DELETE FROM accounts WHERE id = ?', id);
  },
};
