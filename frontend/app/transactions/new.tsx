import { useLocalSearchParams } from 'expo-router';

import { QueryStatus } from '@/components/ui/query-status';
import { StackPage } from '@/components/ui/stack-page';
import { TransactionForm } from '@/features/transactions/components/transaction-form';
import { useSuggestedAccount } from '@/features/transactions/hooks';
import { todayIso } from '@/utils/dates';
import { goBack } from '@/utils/navigation';

export default function NewTransactionScreen() {
  const { type, account_id } = useLocalSearchParams<{ type?: string; account_id?: string }>();
  const suggested = useSuggestedAccount();
  return (
    <StackPage title="Add transaction">
      {suggested.data === undefined ? (
        <QueryStatus error={suggested.error} onRetry={suggested.refetch} />
      ) : (
        <TransactionForm
          // An account added on the way here becomes the new suggestion.
          key={suggested.data}
          defaultValues={{
            type: type === 'INCOME' ? 'INCOME' : 'EXPENSE',
            amount: '',
            category_id: '',
            subcategory_id: '',
            account_id: account_id ?? suggested.data,
            occurred_on: todayIso(),
            merchant: '',
            description: '',
          }}
          onSaved={() => goBack('/transactions')}
        />
      )}
    </StackPage>
  );
}
