import { router, useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmButton } from '@/components/ui/confirm-button';
import { DetailRow } from '@/components/ui/detail-row';
import { QueryStatus } from '@/components/ui/query-status';
import { StackPage } from '@/components/ui/stack-page';
import { useDeleteTransaction, useTransaction } from '@/features/transactions/hooks';
import { formatDate } from '@/utils/dates';
import { formatMoney } from '@/utils/money';
import { goBack } from '@/utils/navigation';

export default function TransactionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: transaction, error, refetch } = useTransaction(id);
  const remove = useDeleteTransaction(id);

  if (!transaction) {
    return (
      <StackPage title="Transaction">
        <QueryStatus error={error} onRetry={refetch} />
      </StackPage>
    );
  }

  const isIncome = transaction.type === 'INCOME';
  return (
    <StackPage title={isIncome ? 'Income' : 'Expense'}>
      <Card>
        <Text className={`text-3xl font-bold ${isIncome ? 'text-secondary' : 'text-danger'}`}>
          {isIncome ? '+' : '-'}
          {formatMoney(transaction.amount)}
        </Text>
        <DetailRow label="Date" value={formatDate(transaction.occurred_on)} />
        <DetailRow
          label="Category"
          value={transaction.parent_category_name ?? transaction.category_name}
        />
        {transaction.parent_category_name && (
          <DetailRow label="Subcategory" value={transaction.category_name} />
        )}
        <DetailRow
          label={isIncome ? 'Account credited' : 'Paid from'}
          value={transaction.account_name}
        />
        {transaction.merchant && <DetailRow label="Merchant" value={transaction.merchant} />}
        {transaction.description && (
          <DetailRow label="Description" value={transaction.description} />
        )}
      </Card>
      <Button label="Edit" onPress={() => router.push(`/transactions/${id}/edit`)} />
      <ConfirmButton
        label="Delete"
        question="This removes the transaction for good and updates the account balance."
        loading={remove.isPending}
        error={remove.error}
        onConfirm={() => remove.mutate(undefined, { onSuccess: () => goBack('/transactions') })}
      />
    </StackPage>
  );
}
