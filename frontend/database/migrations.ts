import type { SQLiteDatabase } from 'expo-sqlite';

import { defaultCategories } from '@/database/default-categories';

/** The tables that hold the user's records, parents before the tables that point at them. */
export const TABLES = ['accounts', 'categories', 'transactions', 'transfers', 'receipts'] as const;

/**
 * Amounts are whole paise. Ids are unique across phones, and every row says when it last changed,
 * so two copies of the data can be merged later. For the same reason a deletion leaves a note in
 * deleted_records.
 */
const FIRST_SCHEMA = `
CREATE TABLE accounts (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 100),
  bank_name TEXT,
  type TEXT NOT NULL CHECK (type IN ('SAVINGS', 'CURRENT', 'CASH', 'WALLET', 'OTHER')),
  opening_balance INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'INR',
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;

CREATE TABLE categories (
  id TEXT PRIMARY KEY NOT NULL,
  parent_id TEXT CHECK (parent_id <> id),
  type TEXT NOT NULL CHECK (type IN ('INCOME', 'EXPENSE')),
  name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 60),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (id, type),
  FOREIGN KEY (parent_id, type) REFERENCES categories (id, type)
) STRICT;
CREATE UNIQUE INDEX top_category_name ON categories (type, lower(name)) WHERE parent_id IS NULL;
CREATE UNIQUE INDEX subcategory_name ON categories (parent_id, lower(name))
  WHERE parent_id IS NOT NULL;

CREATE TABLE transactions (
  id TEXT PRIMARY KEY NOT NULL,
  account_id TEXT NOT NULL REFERENCES accounts (id),
  category_id TEXT NOT NULL,
  type TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0),
  occurred_on TEXT NOT NULL CHECK (occurred_on IS date(occurred_on)),
  description TEXT,
  merchant TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  -- Including the type stops an expense from using an income category.
  FOREIGN KEY (category_id, type) REFERENCES categories (id, type)
) STRICT;
CREATE INDEX transactions_by_date ON transactions (occurred_on, created_at);
CREATE INDEX transactions_by_account ON transactions (account_id, occurred_on);
CREATE INDEX transactions_by_category ON transactions (category_id, occurred_on);

CREATE TABLE transfers (
  id TEXT PRIMARY KEY NOT NULL,
  from_account_id TEXT NOT NULL REFERENCES accounts (id),
  to_account_id TEXT NOT NULL REFERENCES accounts (id) CHECK (from_account_id <> to_account_id),
  amount INTEGER NOT NULL CHECK (amount > 0),
  occurred_on TEXT NOT NULL CHECK (occurred_on IS date(occurred_on)),
  description TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;
CREATE INDEX transfers_by_date ON transfers (occurred_on, created_at);
CREATE INDEX transfers_from ON transfers (from_account_id);
CREATE INDEX transfers_to ON transfers (to_account_id);

-- What was read from a photo of a bill. It has a transaction once the user has confirmed it.
CREATE TABLE receipts (
  id TEXT PRIMARY KEY NOT NULL,
  image_sha256 TEXT NOT NULL UNIQUE,
  transaction_id TEXT UNIQUE REFERENCES transactions (id) ON DELETE CASCADE,
  merchant TEXT,
  bill_date TEXT,
  total_amount INTEGER CHECK (total_amount > 0),
  tax_amount INTEGER CHECK (tax_amount >= 0),
  line_items TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(line_items)),
  suggested_category_name TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;

CREATE TABLE deleted_records (
  table_name TEXT NOT NULL,
  id TEXT NOT NULL,
  deleted_at TEXT NOT NULL,
  PRIMARY KEY (table_name, id)
) STRICT;
${TABLES.map(
  (table) => `
CREATE TRIGGER ${table}_deleted AFTER DELETE ON ${table} BEGIN
  INSERT OR REPLACE INTO deleted_records
  VALUES ('${table}', old.id, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));
END;`,
).join('')}

CREATE TABLE settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL) STRICT;
`;

/** Each step runs once, in order. Never change a released step: add another one. */
const STEPS: ((db: SQLiteDatabase) => Promise<void>)[] = [
  async (db) => {
    await db.execAsync(FIRST_SCHEMA);
    const now = new Date().toISOString();
    for (const { id, parent_id, type, name } of defaultCategories()) {
      await db.runAsync(
        'INSERT INTO categories VALUES (?, ?, ?, ?, ?, ?)',
        id, parent_id, type, name, now, now,
      );
    }
  },
];

export const SCHEMA_VERSION = STEPS.length;

export async function migrate(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  if (current > SCHEMA_VERSION) {
    throw new Error('Your data was saved by a newer RupeeWise. Please install the latest version.');
  }
  for (let version = current; version < SCHEMA_VERSION; version++) {
    await db.withTransactionAsync(async () => {
      await STEPS[version](db);
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
  }
}
