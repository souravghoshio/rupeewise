import type { SQLiteDatabase } from 'expo-sqlite';

import type { IsoDate, Money } from '@/types/finance';
import type { ReceiptItem } from '@/types/receipt';
import { fromPaise, toPaise } from '@/utils/money';

export type StoredReceipt = {
  id: string;
  image_sha256: string;
  /** Set once the user has confirmed the bill. */
  transaction_id: string | null;
  merchant: string | null;
  bill_date: IsoDate | null;
  total_amount: Money | null;
  tax_amount: Money | null;
  line_items: ReceiptItem[];
  suggested_category_name: string | null;
};

type ReceiptRow = Omit<StoredReceipt, 'total_amount' | 'tax_amount' | 'line_items'> & {
  total_amount: number | null;
  tax_amount: number | null;
  line_items: string;
};

const toReceipt = (row: ReceiptRow): StoredReceipt => ({
  ...row,
  total_amount: row.total_amount === null ? null : fromPaise(row.total_amount),
  tax_amount: row.tax_amount === null ? null : fromPaise(row.tax_amount),
  line_items: JSON.parse(row.line_items),
});

async function getBy(db: SQLiteDatabase, column: 'id' | 'image_sha256', value: string) {
  const row = await db.getFirstAsync<ReceiptRow>(
    `SELECT * FROM receipts WHERE ${column} = ?`,
    value,
  );
  return row && toReceipt(row);
}

export const receiptRepository = {
  get: (db: SQLiteDatabase, id: string) => getBy(db, 'id', id),
  getByImage: (db: SQLiteDatabase, sha256: string) => getBy(db, 'image_sha256', sha256),

  async insert(db: SQLiteDatabase, receipt: StoredReceipt, now: string) {
    await db.runAsync(
      `INSERT INTO receipts (id, image_sha256, merchant, bill_date, total_amount, tax_amount,
         line_items, suggested_category_name, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      receipt.id,
      receipt.image_sha256,
      receipt.merchant,
      receipt.bill_date,
      receipt.total_amount === null ? null : toPaise(receipt.total_amount),
      receipt.tax_amount === null ? null : toPaise(receipt.tax_amount),
      JSON.stringify(receipt.line_items),
      receipt.suggested_category_name,
      now,
      now,
    );
  },

  async confirm(db: SQLiteDatabase, id: string, transactionId: string, now: string) {
    await db.runAsync(
      'UPDATE receipts SET transaction_id = ?, updated_at = ? WHERE id = ?',
      transactionId,
      now,
      id,
    );
  },
};
