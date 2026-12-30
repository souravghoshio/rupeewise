import { Text } from 'react-native';

import { Card } from '@/components/ui/card';
import { DetailRow } from '@/components/ui/detail-row';
import { Notice } from '@/components/ui/notice';
import { QueryStatus } from '@/components/ui/query-status';
import { toExpenseValues } from '@/features/receipts/form-values';
import { useConfirmReceipt } from '@/features/receipts/hooks';
import { EntryForm } from '@/features/transactions/components/transaction-form';
import { useSuggestedAccount } from '@/features/transactions/hooks';
import type { Receipt, ReceiptItem } from '@/types/receipt';
import { formatMoney } from '@/utils/money';

type ReceiptReviewProps = { receipt: Receipt; onSaved: () => void };

/** The details that were read, ready to be corrected. Nothing is saved until the user says so. */
export function ReceiptReview({ receipt, onSaved }: ReceiptReviewProps) {
  const save = useConfirmReceipt(receipt.id);
  const suggested = useSuggestedAccount();
  const duplicate = receipt.possible_duplicate;
  return (
    <>
      <Text className="text-base leading-6 text-ink-muted">
        Check these details against your bill. The expense is saved only when you tap Add expense.
      </Text>
      {duplicate && (
        <Notice>
          {`You already have an expense with this amount and date (${
            duplicate.merchant ?? duplicate.category_name
          }). Add this one only if it is a different bill.`}
        </Notice>
      )}
      {receipt.total_matches_items === false && (
        <Notice>
          The items do not add up to the total. Please check the amount against your bill.
        </Notice>
      )}
      {suggested.data === undefined ? (
        <QueryStatus error={suggested.error} onRetry={suggested.refetch} />
      ) : (
        <EntryForm
          expenseOnly
          defaultValues={toExpenseValues(receipt, suggested.data)}
          save={save}
          submitLabel="Add expense"
          onSaved={onSaved}
        />
      )}
      {(receipt.line_items.length > 0 || receipt.tax_amount) && (
        <Card>
          <Text accessibilityRole="header" className="text-lg font-semibold text-ink">
            Read from the bill
          </Text>
          {receipt.line_items.map((item, index) => (
            <DetailRow key={index} label={itemLabel(item)} value={moneyOrDash(item.amount)} />
          ))}
          {receipt.tax_amount && (
            <DetailRow label="Tax" value={formatMoney(receipt.tax_amount)} />
          )}
        </Card>
      )}
    </>
  );
}

const itemLabel = ({ name, quantity }: ReceiptItem) =>
  quantity && quantity !== '1' ? `${name} × ${quantity}` : name;

const moneyOrDash = (amount: string | null) => (amount ? formatMoney(amount) : '–');
