import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import { migrate } from '@/database/migrations';

const DATABASE_NAME = 'rupeewise.db';

let opening: Promise<SQLiteDatabase> | undefined;

/** The phone's own database, opened and brought up to date once. */
export function getDb(): Promise<SQLiteDatabase> {
  opening ??= open().catch((error) => {
    // The next call tries again instead of failing for as long as the app is open.
    opening = undefined;
    throw error;
  });
  return opening;
}

async function open(): Promise<SQLiteDatabase> {
  const db = await openDatabaseAsync(DATABASE_NAME);
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  await migrate(db);
  return db;
}

let lastWrite: Promise<unknown> = Promise.resolve();

/**
 * Saves everything in `task`, or nothing if it throws. Every write goes through here: they take
 * turns, because a write from elsewhere would otherwise become part of an unfinished one.
 */
export function write<T>(task: (db: SQLiteDatabase) => Promise<T>): Promise<T> {
  const result = lastWrite.then(async () => {
    const db = await getDb();
    let value!: T;
    await db.withTransactionAsync(async () => {
      value = await task(db);
    });
    return value;
  });
  lastWrite = result.catch(() => undefined);
  return result;
}
