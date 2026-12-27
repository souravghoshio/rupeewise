import { useLocalSearchParams } from 'expo-router';

import { StackPage } from '@/components/ui/stack-page';
import { TransactionForm } from '@/features/transactions/components/transaction-form';
import { todayIso } from '@/utils/dates';
import { goBack } from '@/utils/navigation';

export default function NewTransactionScreen() {
  const { type, account_id } = useLocalSearchParams<{ type?: string; account_id?: string }>();
  return (
    <StackPage title="Add transaction">
      <TransactionForm
        defaultValues={{
          type: type === 'INCOME' ? 'INCOME' : 'EXPENSE',
          amount: '',
          category_id: '',
          subcategory_id: '',
          account_id: account_id ?? '',
          occurred_on: todayIso(),
          merchant: '',
          description: '',
        }}
        onSaved={() => goBack('/transactions')}
      />
    </StackPage>
  );
}
