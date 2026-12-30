import type { SQLiteDatabase } from 'expo-sqlite';

import type { Transfer, TransferInput } from '@/types/finance';
import { fromPaise, toPaise } from '@/utils/money';

type TransferRow = Omit<Transfer, 'amount'> & { amount: number };

const SELECT = `
  SELECT t.*, f.name AS from_account_name, o.name AS to_account_name
  FROM transfers t
  JOIN accounts f ON f.id = t.from_account_id
  JOIN accounts o ON o.id = t.to_account_id`;

const toTransfer = (row: TransferRow): Transfer => ({ ...row, amount: fromPaise(row.amount) });

export const transferRepository = {
  async get(db: SQLiteDatabase, id: string): Promise<Transfer | null> {
    const row = await db.getFirstAsync<TransferRow>(`${SELECT} WHERE t.id = ?`, id);
    return row && toTransfer(row);
  },

  /** Transfers into or out of one account, or all of them. */
  async search(db: SQLiteDatabase, accountId: string | null, limit: number, offset: number) {
    const where = 'WHERE $account IS NULL OR $account IN (t.from_account_id, t.to_account_id)';
    const rows = await db.getAllAsync<TransferRow>(
      `${SELECT} ${where}
       ORDER BY t.occurred_on DESC, t.created_at DESC, t.id LIMIT $limit OFFSET $offset`,
      { $account: accountId, $limit: limit, $offset: offset },
    );
    const count = await db.getFirstAsync<{ total: number }>(
      `SELECT count(*) AS total FROM transfers t ${where}`,
      { $account: accountId },
    );
    return { items: rows.map(toTransfer), total: count?.total ?? 0 };
  },

  async insert(db: SQLiteDatabase, id: string, input: TransferInput, now: string) {
    await db.runAsync(
      `INSERT INTO transfers (id, from_account_id, to_account_id, amount, occurred_on, description,
         created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      input.from_account_id,
      input.to_account_id,
      toPaise(input.amount),
      input.occurred_on,
      input.description,
      now,
      now,
    );
  },

  async remove(db: SQLiteDatabase, id: string) {
    await db.runAsync('DELETE FROM transfers WHERE id = ?', id);
  },
};
