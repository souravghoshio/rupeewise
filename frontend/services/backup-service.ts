import { z } from 'zod';

import { getDb, write } from '@/database/connection';
import { SCHEMA_VERSION, TABLES } from '@/database/migrations';
import { backupRepository } from '@/repositories/backup-repository';
import { settingsRepository } from '@/repositories/settings-repository';
import { transactionRepository } from '@/repositories/transaction-repository';
import { pickTextFile, shareTextFile } from '@/services/text-files';
import { AppError } from '@/utils/app-error';
import { toCsv } from '@/utils/csv';
import { todayIso } from '@/utils/dates';

const REMIND_AFTER_MS = 7 * 24 * 60 * 60 * 1000;

const rows = z.array(z.record(z.string(), z.union([z.string(), z.number(), z.null()])));

const backupSchema = z.object({
  app: z.literal('RupeeWise'),
  schema_version: z.number().int().positive(),
  made_at: z.iso.datetime(),
  full_name: z.string().trim().min(1).max(100),
  tables: z.object(
    Object.fromEntries([...TABLES, 'deleted_records'].map((table) => [table, rows])),
  ),
});

export type Backup = z.infer<typeof backupSchema>;

export type BackupStatus = {
  /** When a backup file was last made on this phone. */
  made_at: string | null;
  /** Some transactions have been without a backup for a week. */
  is_due: boolean;
};

const notABackup = () =>
  new AppError('not_a_backup', 'This is not a RupeeWise backup, or the file is damaged.');

export const backupService = {
  async status(): Promise<BackupStatus> {
    const db = await getDb();
    const made_at = await settingsRepository.get(db, 'backup_made_at');
    const unsaved = await backupRepository.oldestChangeSince(db, made_at ?? '');
    return {
      made_at,
      is_due: unsaved !== null && Date.now() - Date.parse(unsaved) > REMIND_AFTER_MS,
    };
  },

  /** Everything in one text. It never holds the Gemini key, which is not in the database. */
  build: (): Promise<Backup> =>
    write(async (db) => ({
      app: 'RupeeWise',
      schema_version: SCHEMA_VERSION,
      made_at: new Date().toISOString(),
      full_name: (await settingsRepository.get(db, 'full_name')) ?? 'Me',
      tables: await backupRepository.readAll(db),
    })),

  /** Makes a backup file and offers the phone's apps, such as Google Drive, to keep it in. */
  async save(): Promise<void> {
    const backup = await backupService.build();
    await shareTextFile(
      `rupeewise-backup-${todayIso()}.json`,
      'application/json',
      JSON.stringify(backup),
    );
    await write((db) => settingsRepository.set(db, 'backup_made_at', backup.made_at));
  },

  /** Lets the user pick a backup file. Nothing changes until it is given to `restore`. */
  async choose(): Promise<Backup | null> {
    const text = await pickTextFile();
    return text === null ? null : parseBackup(text);
  },

  /** Replaces everything on this phone with the backup. */
  async restore(backup: Backup): Promise<void> {
    try {
      await write(async (db) => {
        await backupRepository.replaceAll(db, backup.tables);
        await settingsRepository.set(db, 'full_name', backup.full_name);
        await settingsRepository.set(db, 'backup_made_at', backup.made_at);
      });
    } catch {
      throw notABackup();
    }
  },

  /** All transactions as a table for Excel or Google Sheets. It cannot be restored from. */
  async exportCsv(): Promise<void> {
    const transactions = await transactionRepository.all(await getDb());
    const table = transactions.map((item) => [
      item.occurred_on,
      item.type === 'INCOME' ? 'Income' : 'Expense',
      item.amount,
      item.parent_category_name ?? item.category_name,
      item.parent_category_name ? item.category_name : '',
      item.account_name,
      item.merchant ?? '',
      item.description ?? '',
    ]);
    const header = [
      'Date', 'Type', 'Amount', 'Category', 'Subcategory', 'Account', 'Merchant', 'Description',
    ];
    await shareTextFile(
      `rupeewise-transactions-${todayIso()}.csv`,
      'text/csv',
      toCsv([header, ...table]),
    );
  },
};

export function parseBackup(text: string): Backup {
  let content: unknown;
  try {
    content = JSON.parse(text);
  } catch {
    throw notABackup();
  }
  const result = backupSchema.safeParse(content);
  if (!result.success) throw notABackup();
  if (result.data.schema_version > SCHEMA_VERSION) {
    throw new AppError(
      'backup_too_new',
      'This backup was made by a newer RupeeWise. Install the latest version first.',
    );
  }
  return result.data;
}
