import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useForm, useWatch } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { DateField } from '@/components/ui/date-picker';
import { EmptyState } from '@/components/ui/empty-state';
import { FormError } from '@/components/ui/form-error';
import { FormField } from '@/components/ui/form-field';
import { QueryStatus } from '@/components/ui/query-status';
import { SelectField } from '@/components/ui/select';
import { StackPage } from '@/components/ui/stack-page';
import { useAccounts } from '@/features/accounts/hooks';
import { accountOptions } from '@/features/accounts/options';
import { useCreateTransfer } from '@/features/transfers/hooks';
import { transferSchema } from '@/features/transfers/schemas';
import { useFormApiErrors } from '@/hooks/use-form-api-errors';
import { todayIso } from '@/utils/dates';
import { goBack } from '@/utils/navigation';

export default function NewTransferScreen() {
  const { data: accounts, error, refetch } = useAccounts();
  const create = useCreateTransfer();
  const form = useForm({
    resolver: zodResolver(transferSchema),
    defaultValues: {
      from_account_id: '',
      to_account_id: '',
      amount: '',
      occurred_on: todayIso(),
      description: '',
    },
  });
  const formError = useFormApiErrors(form, create.error);
  const source = useWatch({ control: form.control, name: 'from_account_id' });
  const submit = form.handleSubmit((values) =>
    create.mutate(values, { onSuccess: () => goBack('/transfers') }),
  );

  if (!accounts) {
    return (
      <StackPage title="Transfer money">
        <QueryStatus error={error} onRetry={refetch} />
      </StackPage>
    );
  }

  const options = accountOptions(accounts);
  if (options.length < 2) {
    return (
      <StackPage title="Transfer money">
        <EmptyState
          title="You need two active accounts"
          message="A transfer moves money from one of your accounts to another."
          action={{ label: 'Add account', onPress: () => router.push('/accounts/new') }}
        />
      </StackPage>
    );
  }

  return (
    <StackPage title="Transfer money">
      <FormError message={formError} />
      <SelectField
        control={form.control}
        name="from_account_id"
        label="From"
        options={options}
        onChanged={(id) => {
          if (id === form.getValues('to_account_id')) form.setValue('to_account_id', '');
        }}
      />
      <SelectField
        control={form.control}
        name="to_account_id"
        label="To"
        options={options.filter((option) => option.value !== source)}
      />
      <FormField
        control={form.control}
        name="amount"
        label="Amount (₹)"
        placeholder="0.00"
        keyboardType="decimal-pad"
      />
      <DateField control={form.control} name="occurred_on" label="Date" />
      <FormField control={form.control} name="description" label="Description (optional)" />
      <Button label="Transfer" onPress={() => submit()} loading={create.isPending} />
    </StackPage>
  );
}
