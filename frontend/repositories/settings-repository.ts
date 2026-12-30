import type { SQLiteDatabase } from 'expo-sqlite';

/** `backup_made_at` belongs to this phone, so a backup file leaves it out. */
export type SettingKey = 'full_name' | 'backup_made_at';

export const settingsRepository = {
  async get(db: SQLiteDatabase, key: SettingKey): Promise<string | null> {
    const row = await db.getFirstAsync<{ value: string }>(
      'SELECT value FROM settings WHERE key = ?',
      key,
    );
    return row?.value ?? null;
  },

  async set(db: SQLiteDatabase, key: SettingKey, value: string) {
    await db.runAsync('INSERT OR REPLACE INTO settings VALUES (?, ?)', key, value);
  },
};
