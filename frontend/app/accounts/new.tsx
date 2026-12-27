import { StackPage } from '@/components/ui/stack-page';
import { AccountForm } from '@/features/accounts/components/account-form';
import { goBack } from '@/utils/navigation';

export default function NewAccountScreen() {
  return (
    <StackPage title="Add account">
      <AccountForm onSaved={() => goBack('/accounts')} />
    </StackPage>
  );
}
