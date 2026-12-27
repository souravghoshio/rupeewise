import { useLocalSearchParams } from 'expo-router';

import { QueryStatus } from '@/components/ui/query-status';
import { StackPage } from '@/components/ui/stack-page';
import { TransactionForm } from '@/features/transactions/components/transaction-form';
import { useTransaction } from '@/features/transactions/hooks';
import { toFormValues } from '@/features/transactions/schemas';
import { goBack } from '@/utils/navigation';

export default function EditTransactionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: transaction, error, refetch } = useTransaction(id);
  return (
    <StackPage title="Edit transaction">
      {transaction ? (
        <TransactionForm
          id={id}
          defaultValues={toFormValues(transaction)}
          onSaved={() => goBack(`/transactions/${id}`)}
        />
      ) : (
        <QueryStatus error={error} onRetry={refetch} />
      )}
    </StackPage>
  );
}
