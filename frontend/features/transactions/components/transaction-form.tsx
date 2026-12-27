import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useForm, useWatch } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { DateField } from '@/components/ui/date-picker';
import { EmptyState } from '@/components/ui/empty-state';
import { FormError } from '@/components/ui/form-error';
import { FormField } from '@/components/ui/form-field';
import { QueryStatus } from '@/components/ui/query-status';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { SelectField } from '@/components/ui/select';
import { useAccounts } from '@/features/accounts/hooks';
import { accountOptions } from '@/features/accounts/options';
import { useCategories } from '@/features/categories/hooks';
import { groupCategories } from '@/features/categories/tree';
import { useSaveTransaction } from '@/features/transactions/hooks';
import {
  toTransactionInput,
  transactionSchema,
  type TransactionFormValues,
} from '@/features/transactions/schemas';
import { useFormApiErrors } from '@/hooks/use-form-api-errors';

const TYPES = [
  { value: 'EXPENSE' as const, label: 'Expense' },
  { value: 'INCOME' as const, label: 'Income' },
];

type TransactionFormProps = {
  /** The transaction being edited; leave out to create one. */
  id?: string;
  defaultValues: TransactionFormValues;
  onSaved: () => void;
};

export function TransactionForm({ id, defaultValues, onSaved }: TransactionFormProps) {
  const accounts = useAccounts();
  const categories = useCategories();
  const save = useSaveTransaction(id);
  const form = useForm({ resolver: zodResolver(transactionSchema), defaultValues });
  const formError = useFormApiErrors(form, save.error);
  const [type, categoryId] = useWatch({ control: form.control, name: ['type', 'category_id'] });

  if (!accounts.data || !categories.data) {
    return (
      <QueryStatus
        error={accounts.error ?? categories.error}
        onRetry={() => {
          void accounts.refetch();
          void categories.refetch();
        }}
      />
    );
  }

  // An archived account stays selectable only for an entry that already uses it.
  const usable = accountOptions(accounts.data, id ? defaultValues.account_id : undefined);
  if (usable.length === 0) {
    return (
      <EmptyState
        title="Add an account first"
        message="Every transaction belongs to an account, such as your bank account or cash."
        action={{ label: 'Add account', onPress: () => router.push('/accounts/new') }}
      />
    );
  }

  const groups = groupCategories(categories.data, type);
  const subcategories = groups.find((group) => group.id === categoryId)?.children ?? [];
  const submit = form.handleSubmit((values) =>
    save.mutate(toTransactionInput(values), { onSuccess: onSaved }),
  );

  return (
    <>
      <FormError message={formError} />
      <SegmentedControl
        label="Type"
        options={TYPES}
        value={type}
        onChange={(next) => {
          if (next === type) return;
          form.setValue('type', next);
          form.setValue('category_id', '');
          form.setValue('subcategory_id', '');
        }}
      />
      <FormField
        control={form.control}
        name="amount"
        label="Amount (₹)"
        placeholder="0.00"
        keyboardType="decimal-pad"
      />
      <SelectField
        control={form.control}
        name="category_id"
        label="Category"
        options={groups.map(({ id: value, name: label }) => ({ value, label }))}
        onChanged={() => form.setValue('subcategory_id', '')}
      />
      {subcategories.length > 0 && (
        <SelectField
          control={form.control}
          name="subcategory_id"
          label="Subcategory (optional)"
          clearable
          options={subcategories.map(({ id: value, name: label }) => ({ value, label }))}
        />
      )}
      <SelectField
        control={form.control}
        name="account_id"
        label={type === 'INCOME' ? 'Account credited' : 'Paid from'}
        options={usable}
      />
      <DateField control={form.control} name="occurred_on" label="Date" />
      {type === 'EXPENSE' && (
        <FormField control={form.control} name="merchant" label="Merchant (optional)" />
      )}
      <FormField control={form.control} name="description" label="Description (optional)" />
      <Button
        label={id ? 'Save changes' : type === 'INCOME' ? 'Add income' : 'Add expense'}
        onPress={() => submit()}
        loading={save.isPending}
      />
    </>
  );
}
