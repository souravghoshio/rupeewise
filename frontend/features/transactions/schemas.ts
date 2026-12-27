import { z } from 'zod';

import type { TransactionInput } from '@/services/transaction-service';
import type { Transaction } from '@/types/finance';
import {
  optionalText,
  pastOrPresentDate,
  positiveMoney,
  requiredChoice,
} from '@/utils/form-schemas';

export const transactionSchema = z.object({
  type: z.enum(['INCOME', 'EXPENSE']),
  amount: positiveMoney,
  category_id: requiredChoice('Choose a category'),
  subcategory_id: z.string(),
  account_id: requiredChoice('Choose an account'),
  occurred_on: pastOrPresentDate,
  merchant: optionalText(120),
  description: optionalText(500),
});

export type TransactionFormValues = z.input<typeof transactionSchema>;

/** The API stores one category: the subcategory when there is one, otherwise the parent. */
export function toTransactionInput(values: z.output<typeof transactionSchema>): TransactionInput {
  const { subcategory_id, ...input } = values;
  return {
    ...input,
    category_id: subcategory_id || input.category_id,
    merchant: input.type === 'EXPENSE' ? input.merchant : null,
  };
}

export function toFormValues(transaction: Transaction): TransactionFormValues {
  const { parent_category_id, category_id } = transaction;
  return {
    type: transaction.type,
    amount: transaction.amount,
    category_id: parent_category_id ?? category_id,
    subcategory_id: parent_category_id ? category_id : '',
    account_id: transaction.account_id,
    occurred_on: transaction.occurred_on,
    merchant: transaction.merchant ?? '',
    description: transaction.description ?? '',
  };
}
