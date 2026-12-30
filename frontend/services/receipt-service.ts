import { CryptoDigestAlgorithm, digestStringAsync, randomUUID } from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import { getDb, write } from '@/database/connection';
import { categoryRepository } from '@/repositories/category-repository';
import { receiptRepository, type StoredReceipt } from '@/repositories/receipt-repository';
import { transactionRepository } from '@/repositories/transaction-repository';
import { checkApiKey, readBill } from '@/services/gemini';
import { secretStorage } from '@/services/secret-storage';
import { addTransaction } from '@/services/transaction-service';
import type { Category, Money, Transaction, TransactionInput } from '@/types/finance';
import type { BillReading, Receipt } from '@/types/receipt';
import { AppError, notFound } from '@/utils/app-error';
import { isIsoDate, todayIso } from '@/utils/dates';
import { fromPaise, toPaise } from '@/utils/money';

const MAX_ITEMS = 200;
const MAX_PAISE = 99_999_999_999_999;
/** Bills are often rounded to a whole rupee. */
const ROUNDING_PAISE = 100;
const OLDEST_DATE = '2000-01-01';

export const scannerKey = {
  /** Only the end of the key, to recognise it by. */
  async hint(): Promise<string | null> {
    const key = await secretStorage.get('gemini_api_key');
    return key && key.slice(-4);
  },
  async save(key: string): Promise<void> {
    await checkApiKey(key);
    await secretStorage.set('gemini_api_key', key);
  },
  remove: () => secretStorage.remove('gemini_api_key'),
};

export const receiptService = {
  /**
   * Reads a bill without saving any expense. The image is a JPEG as base64. A photo that was read
   * before is not sent again.
   */
  async read(image: string): Promise<Receipt> {
    const db = await getDb();
    const sha256 = await digestStringAsync(CryptoDigestAlgorithm.SHA256, image);
    const known = await receiptRepository.getByImage(db, sha256);
    if (known) return describe(db, requireUnconfirmed(known));

    const apiKey = await secretStorage.get('gemini_api_key');
    if (!apiKey) {
      throw new AppError('scanner_not_set_up', 'Add your Gemini API key to scan bills.');
    }
    const names = (await expenseCategories(db)).map((category) => category.name);
    const categoryNames = [...new Set(names)];
    const reading = await readBill(apiKey, image, categoryNames);
    const receipt = toReceipt(reading, sha256, categoryNames);
    await write((tx) => receiptRepository.insert(tx, receipt, new Date().toISOString()));
    return describe(db, receipt);
  },

  /** Saves the checked details as an expense. The only place where a bill becomes one. */
  confirm: (id: string, input: TransactionInput): Promise<Transaction> =>
    write(async (db) => {
      const receipt = await receiptRepository.get(db, id);
      if (!receipt) throw notFound('Bill');
      requireUnconfirmed(receipt);
      const transaction = await addTransaction(db, { ...input, type: 'EXPENSE' });
      await receiptRepository.confirm(db, id, transaction.id, new Date().toISOString());
      return transaction;
    }),
};

function requireUnconfirmed(receipt: StoredReceipt): StoredReceipt {
  if (receipt.transaction_id) {
    throw new AppError('receipt_already_added', 'You have already added this bill.');
  }
  return receipt;
}

/** Keeps what is usable. Anything doubtful is left empty for the user to fill in. */
function toReceipt(reading: BillReading, sha256: string, categoryNames: string[]): StoredReceipt {
  const fail = (message: string) => new AppError('bill_not_readable', message);
  if (!reading.is_bill) throw fail('This does not look like a bill. Try another photo.');
  const currency = (reading.currency ?? 'INR').toUpperCase();
  if (currency !== 'INR') {
    throw fail(
      `This bill is in ${currency.slice(0, 3)}, and RupeeWise only handles rupees. ` +
        'Add the expense yourself with the amount in rupees.',
    );
  }
  const total = money(reading.total, 1);
  const merchant = reading.merchant?.slice(0, 120).trim() || null;
  if (!total && !merchant && reading.items.length === 0) {
    throw fail(
      'The details could not be read. Try again in good light, with the whole bill flat and in focus.',
    );
  }
  const tax = money(reading.tax, 0);
  const date = reading.bill_date;
  const isUsableDate = date && isIsoDate(date) && date >= OLDEST_DATE && date <= todayIso();
  const category = reading.category_name;
  return {
    id: randomUUID(),
    image_sha256: sha256,
    transaction_id: null,
    merchant,
    bill_date: isUsableDate ? date : null,
    total_amount: total,
    tax_amount: tax && total && toPaise(tax) > toPaise(total) ? null : tax,
    line_items: reading.items.slice(0, MAX_ITEMS).map((item) => ({
      name: item.name.slice(0, 200),
      quantity: item.quantity === null ? null : String(Number(item.quantity.toFixed(2))),
      amount: money(item.amount),
    })),
    suggested_category_name: category && categoryNames.includes(category) ? category : null,
  };
}

/** Rupees to two decimals, or null if the amount is impossible. */
function money(rupees: number | null, leastPaise = -MAX_PAISE): Money | null {
  const paise = rupees === null ? NaN : Math.round(rupees * 100);
  return paise >= leastPaise && paise <= MAX_PAISE ? fromPaise(paise) : null;
}

async function describe(db: SQLiteDatabase, receipt: StoredReceipt): Promise<Receipt> {
  const { total_amount, bill_date } = receipt;
  const category = findByName(await expenseCategories(db), receipt.suggested_category_name);
  return {
    ...receipt,
    total_matches_items: totalMatchesItems(receipt),
    suggested_category_id: category?.id ?? null,
    suggested_parent_category_id: category?.parent_id ?? null,
    possible_duplicate:
      total_amount && bill_date
        ? await transactionRepository.findExpense(db, total_amount, bill_date)
        : null,
  };
}

const expenseCategories = async (db: SQLiteDatabase) =>
  (await categoryRepository.list(db)).filter((category) => category.type === 'EXPENSE');

/** Found by name each time, because it may have been renamed or deleted since. */
function findByName(categories: Category[], name: string | null): Category | undefined {
  const matches = categories.filter((category) => category.name === name);
  // A subcategory says more than a parent with the same name.
  return matches.find((category) => category.parent_id) ?? matches[0];
}

function totalMatchesItems({ line_items, total_amount, tax_amount }: StoredReceipt) {
  const amounts = line_items.map((item) => item.amount);
  if (!total_amount || amounts.length === 0 || amounts.includes(null)) return null;
  const items = amounts.reduce((sum, amount) => sum + toPaise(amount!), 0);
  // Some bills print prices with the tax included, others add it at the end.
  return [0, toPaise(tax_amount ?? '0')].some(
    (tax) => Math.abs(items + tax - toPaise(total_amount)) <= ROUNDING_PAISE,
  );
}
