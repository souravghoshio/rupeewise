import type { SQLiteDatabase } from 'expo-sqlite';

import { TABLES } from '@/database/migrations';

type Row = Record<string, string | number | null>;
export type TableRows = Record<string, Row[]>;

/** The notes about deletions travel too, so a restored copy can still be merged later. */
const COPIED = [...TABLES, 'deleted_records'];

export const backupRepository = {
  async readAll(db: SQLiteDatabase): Promise<TableRows> {
    const tables: TableRows = {};
    for (const table of COPIED) {
      tables[table] = await db.getAllAsync<Row>(`SELECT * FROM ${table}`);
    }
    return tables;
  },

  /**
   * Replaces every record. The tables' own rules refuse impossible values, and what links the
   * records is checked at the end, so a damaged file changes nothing.
   */
  async replaceAll(db: SQLiteDatabase, tables: TableRows) {
    await db.execAsync('PRAGMA defer_foreign_keys = ON');
    for (const table of COPIED) await db.runAsync(`DELETE FROM ${table}`);
    for (const table of COPIED) {
      const rows = tables[table];
      if (!rows.length) continue;
      const known = await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`);
      // A file from an older version lacks newer columns, which then get their usual value.
      const columns = known.map(({ name }) => name).filter((name) => name in rows[0]);
      const values = columns.map((name) => `json_extract(value, '$.${name}')`);
      await db.runAsync(
        `INSERT INTO ${table} (${columns.join(', ')})
         SELECT ${values.join(', ')} FROM json_each(?)`,
        JSON.stringify(rows),
      );
    }
  },

  /** When the oldest transaction that came after `moment` was saved, or null if none did. */
  async oldestChangeSince(db: SQLiteDatabase, moment: string): Promise<string | null> {
    const row = await db.getFirstAsync<{ changed_at: string | null }>(
      'SELECT min(updated_at) AS changed_at FROM transactions WHERE updated_at > ?',
      moment,
    );
    return row?.changed_at ?? null;
  },
};
