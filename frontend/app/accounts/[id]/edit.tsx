import { useLocalSearchParams } from 'expo-router';

import { QueryStatus } from '@/components/ui/query-status';
import { StackPage } from '@/components/ui/stack-page';
import { AccountForm } from '@/features/accounts/components/account-form';
import { useAccount } from '@/features/accounts/hooks';
import { goBack } from '@/utils/navigation';

export default function EditAccountScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: account, error, refetch } = useAccount(id);
  return (
    <StackPage title="Edit account">
      {account ? (
        <AccountForm account={account} onSaved={() => goBack(`/accounts/${id}`)} />
      ) : (
        <QueryStatus error={error} onRetry={refetch} />
      )}
    </StackPage>
  );
}
