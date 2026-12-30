import { zodResolver } from '@hookform/resolvers/zod';
import type { UseMutationResult } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useForm, useWatch } from 'react-hook-form';

import { AmountField } from '@/components/ui/amount-field';
import { Button } from '@/components/ui/button';
import { ChipField } from '@/components/ui/chips';
import { DateField } from '@/components/ui/date-picker';
import { EmptyState } from '@/components/ui/empty-state';
import { FormError } from '@/components/ui/form-error';
import { FormField } from '@/components/ui/form-field';
import { QueryStatus } from '@/components/ui/query-status';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { SelectField } from '@/components/ui/select';
import { useAccounts } from '@/features/accounts/hooks';
import { accountOptions } from '@/features/accounts/options';
import { CategoryField } from '@/features/categories/components/category-field';
import { useCategories } from '@/features/categories/hooks';
import { groupCategories } from '@/features/categories/tree';
import { useSaveTransaction } from '@/features/transactions/hooks';
import {
  toTransactionInput,
  transactionSchema,
  type TransactionFormValues,
} from '@/features/transactions/schemas';
import { useFormErrors } from '@/hooks/use-form-errors';
import type { Transaction, TransactionInput } from '@/types/finance';

const TYPES = [
  { value: 'EXPENSE' as const, label: 'Expense' },
  { value: 'INCOME' as const, label: 'Income' },
];

/** With more accounts than this, a list is easier to look through. */
const MAX_CHIPS = 6;

type TransactionFormProps = {
  /** The transaction being edited; leave out to create one. */
  id?: string;
  defaultValues: TransactionFormValues;
  onSaved: () => void;
};

export function TransactionForm({ id, defaultValues, onSaved }: TransactionFormProps) {
  const save = useSaveTransaction(id);
  return (
    <EntryForm
      defaultValues={defaultValues}
      save={save}
      submitLabel={id ? 'Save changes' : undefined}
      // An archived account stays selectable only for an entry that already uses it.
      currentAccountId={id ? defaultValues.account_id : undefined}
      onSaved={onSaved}
    />
  );
}

type EntryFormProps = {
  defaultValues: TransactionFormValues;
  save: UseMutationResult<Transaction, Error, TransactionInput>;
  onSaved: () => void;
  /** "Add income" or "Add expense" if left out. */
  submitLabel?: string;
  currentAccountId?: string;
  /** Hides the choice between income and expense. */
  expenseOnly?: boolean;
};

/** The fields of a transaction, whichever way it is saved. */
export function EntryForm(props: EntryFormProps) {
  const { defaultValues, save, onSaved, submitLabel, currentAccountId, expenseOnly } = props;
  const accounts = useAccounts();
  const categories = useCategories();
  const form = useForm({ resolver: zodResolver(transactionSchema), defaultValues });
  const formError = useFormErrors(form, save.error);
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

  const usable = accountOptions(accounts.data, currentAccountId);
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

  const account = {
    control: form.control,
    name: 'account_id' as const,
    label: type === 'INCOME' ? 'Account credited' : 'Paid from',
  };

  return (
    <>
      <FormError message={formError} />
      {!expenseOnly && (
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
      )}
      <AmountField control={form.control} name="amount" autoFocus={defaultValues.amount === ''} />
      <CategoryField
        control={form.control}
        name="category_id"
        categories={groups}
        onChanged={() => form.setValue('subcategory_id', '')}
      />
      {subcategories.length > 0 && (
        <ChipField
          control={form.control}
          name="subcategory_id"
          label="Subcategory (optional)"
          clearable
          options={subcategories.map(({ id: value, name: label }) => ({ value, label }))}
        />
      )}
      {usable.length <= MAX_CHIPS ? (
        <ChipField {...account} options={usable} />
      ) : (
        <SelectField {...account} options={usable} />
      )}
      <DateField control={form.control} name="occurred_on" label="Date" />
      {type === 'EXPENSE' && (
        <FormField control={form.control} name="merchant" label="Merchant (optional)" />
      )}
      <FormField control={form.control} name="description" label="Description (optional)" />
      <Button
        label={submitLabel ?? (type === 'INCOME' ? 'Add income' : 'Add expense')}
        onPress={() => submit()}
        loading={save.isPending}
      />
    </>
  );
}
