import type { TransactionFormValues } from '@/features/transactions/schemas';
import type { Receipt } from '@/types/receipt';

/** Whatever the scanner could not read starts empty, so the user has to fill it in. */
export function toExpenseValues(receipt: Receipt, accountId: string): TransactionFormValues {
  const { suggested_category_id: category, suggested_parent_category_id: parent } = receipt;
  return {
    type: 'EXPENSE',
    amount: receipt.total_amount ?? '',
    category_id: parent ?? category ?? '',
    subcategory_id: parent && category ? category : '',
    account_id: accountId,
    occurred_on: receipt.bill_date ?? '',
    merchant: receipt.merchant ?? '',
    description: '',
  };
}
