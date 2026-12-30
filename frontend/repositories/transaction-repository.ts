import type { SQLiteBindValue, SQLiteDatabase } from 'expo-sqlite';

import type {
  EntryType,
  IsoDate,
  Money,
  Transaction,
  TransactionFilters,
  TransactionInput,
  TransactionSort,
} from '@/types/finance';
import { fromPaise, toPaise } from '@/utils/money';

type TransactionRow = Omit<Transaction, 'amount'> & { amount: number };

const FROM = `
  FROM transactions t
  JOIN accounts a ON a.id = t.account_id
  JOIN categories c ON c.id = t.category_id
  LEFT JOIN categories p ON p.id = c.parent_id`;

const SELECT = `
  SELECT t.*, a.name AS account_name, c.name AS category_name,
    p.id AS parent_category_id, p.name AS parent_category_name ${FROM}`;

const ORDER: Record<TransactionSort, string> = {
  newest: 't.occurred_on DESC, t.created_at DESC, t.id',
  oldest: 't.occurred_on, t.created_at, t.id',
  amount_high: 't.amount DESC, t.occurred_on DESC, t.id',
  amount_low: 't.amount, t.occurred_on DESC, t.id',
};

const SEARCHED = ['t.description', 't.merchant', 'c.name', 'p.name', 'a.name'];

const toTransaction = (row: TransactionRow): Transaction => ({
  ...row,
  amount: fromPaise(row.amount),
});

function where(filters: TransactionFilters) {
  const conditions: string[] = [];
  const values: SQLiteBindValue[] = [];
  const add = (condition: string, ...bound: SQLiteBindValue[]) => {
    conditions.push(condition);
    values.push(...bound);
  };
  const { search, type, account_id, category_id, date_from, date_to } = filters;
  if (type) add('t.type = ?', type);
  if (account_id) add('t.account_id = ?', account_id);
  // A parent category also matches its subcategories.
  if (category_id) add('(c.id = ? OR c.parent_id = ?)', category_id, category_id);
  if (date_from) add('t.occurred_on >= ?', date_from);
  if (date_to) add('t.occurred_on <= ?', date_to);
  if (search) {
    // Makes % and _ ordinary characters.
    const pattern = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
    add(
      `(${SEARCHED.map((column) => `${column} LIKE ? ESCAPE '\\'`).join(' OR ')})`,
      ...SEARCHED.map(() => pattern),
    );
  }
  return { sql: conditions.length ? `WHERE ${conditions.join(' AND ')}` : '', values };
}

export const transactionRepository = {
  async get(db: SQLiteDatabase, id: string): Promise<Transaction | null> {
    const row = await db.getFirstAsync<TransactionRow>(`${SELECT} WHERE t.id = ?`, id);
    return row && toTransaction(row);
  },

  async search(db: SQLiteDatabase, filters: TransactionFilters, limit: number, offset: number) {
    const { sql, values } = where(filters);
    const rows = await db.getAllAsync<TransactionRow>(
      `${SELECT} ${sql} ORDER BY ${ORDER[filters.sort ?? 'newest']} LIMIT ? OFFSET ?`,
      [...values, limit, offset],
    );
    const count = await db.getFirstAsync<{ total: number }>(
      `SELECT count(*) AS total ${FROM} ${sql}`,
      values,
    );
    return { items: rows.map(toTransaction), total: count?.total ?? 0 };
  },

  /** Everything, oldest first. */
  async all(db: SQLiteDatabase): Promise<Transaction[]> {
    const rows = await db.getAllAsync<TransactionRow>(`${SELECT} ORDER BY ${ORDER.oldest}`);
    return rows.map(toTransaction);
  },

  async findExpense(db: SQLiteDatabase, amount: Money, occurredOn: IsoDate) {
    const row = await db.getFirstAsync<TransactionRow>(
      `${SELECT} WHERE t.type = 'EXPENSE' AND t.amount = ? AND t.occurred_on = ?`,
      toPaise(amount),
      occurredOn,
    );
    return row && toTransaction(row);
  },

  /** The active account of the entry that was saved last. */
  async lastAccountId(db: SQLiteDatabase): Promise<string | null> {
    const row = await db.getFirstAsync<{ id: string }>(
      `SELECT a.id FROM transactions t JOIN accounts a ON a.id = t.account_id AND a.is_active = 1
       ORDER BY t.created_at DESC LIMIT 1`,
    );
    return row?.id ?? null;
  },

  async insert(db: SQLiteDatabase, id: string, input: TransactionInput, now: string) {
    await db.runAsync(
      `INSERT INTO transactions (type, amount, account_id, category_id, occurred_on, description,
         merchant, updated_at, id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ...bind(input),
      now,
      id,
      now,
    );
  },

  async update(db: SQLiteDatabase, id: string, input: TransactionInput, now: string) {
    await db.runAsync(
      `UPDATE transactions
       SET type = ?, amount = ?, account_id = ?, category_id = ?, occurred_on = ?, description = ?,
         merchant = ?, updated_at = ?
       WHERE id = ?`,
      ...bind(input),
      now,
      id,
    );
  },

  async remove(db: SQLiteDatabase, id: string) {
    await db.runAsync('DELETE FROM transactions WHERE id = ?', id);
  },

  /** Income and expense in paise for a range of dates, both included. */
  async totals(db: SQLiteDatabase, from: IsoDate, to: IsoDate) {
    const row = await db.getFirstAsync<{ income: number; expense: number }>(
      `SELECT ${TOTALS} FROM transactions WHERE occurred_on BETWEEN ? AND ?`,
      from,
      to,
    );
    return row ?? { income: 0, expense: 0 };
  },

  /** The same for each month, week or day that has entries, by that period's first day. */
  totalsByPeriod: (db: SQLiteDatabase, from: IsoDate, to: IsoDate, groupBy: keyof typeof PERIOD) =>
    db.getAllAsync<{ start: IsoDate; income: number; expense: number }>(
      `SELECT ${PERIOD[groupBy]} AS start, ${TOTALS} FROM transactions
       WHERE occurred_on BETWEEN ? AND ? GROUP BY start`,
      from,
      to,
    ),

  /** Paise for each top-level category. Subcategories are counted under their parent. */
  totalsByCategory: (db: SQLiteDatabase, from: IsoDate, to: IsoDate, type: EntryType) =>
    db.getAllAsync<{ id: string; name: string; amount: number }>(
      `SELECT coalesce(p.id, c.id) AS id, coalesce(p.name, c.name) AS name, sum(t.amount) AS amount
       FROM transactions t
       JOIN categories c ON c.id = t.category_id
       LEFT JOIN categories p ON p.id = c.parent_id
       WHERE t.type = ? AND t.occurred_on BETWEEN ? AND ?
       GROUP BY 1, 2`,
      type,
      from,
      to,
    ),
};

const TOTALS = `
  coalesce(sum(amount) FILTER (WHERE type = 'INCOME'), 0) AS income,
  coalesce(sum(amount) FILTER (WHERE type = 'EXPENSE'), 0) AS expense`;

const PERIOD = {
  day: 'occurred_on',
  // The Monday on or before the date.
  week: `date(occurred_on, '-6 days', 'weekday 1')`,
  month: `substr(occurred_on, 1, 8) || '01'`,
};

const bind = (input: TransactionInput) =>
  [
    input.type,
    toPaise(input.amount),
    input.account_id,
    input.category_id,
    input.occurred_on,
    input.description,
    input.merchant,
  ] as const;
