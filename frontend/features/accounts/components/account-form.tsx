import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { Platform } from 'react-native';

import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { FormField } from '@/components/ui/form-field';
import { SelectField } from '@/components/ui/select';
import { ACCOUNT_TYPES } from '@/features/accounts/account-types';
import { useSaveAccount } from '@/features/accounts/hooks';
import { accountSchema } from '@/features/accounts/schemas';
import { useFormErrors } from '@/hooks/use-form-errors';
import { needsBankName } from '@/services/account-service';
import type { Account } from '@/types/finance';

const TYPE_OPTIONS = Object.entries(ACCOUNT_TYPES).map(([value, { label }]) => ({ value, label }));

type AccountFormProps = {
  /** The account being edited; leave out to create one. */
  account?: Account;
  onSaved: () => void;
};

export function AccountForm({ account, onSaved }: AccountFormProps) {
  const save = useSaveAccount(account?.id);
  const form = useForm({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      type: account?.type ?? 'SAVINGS',
      name: account?.name ?? '',
      bank_name: account?.bank_name ?? '',
      opening_balance: account?.opening_balance ?? '',
    },
  });
  const formError = useFormErrors(form, save.error);
  const type = useWatch({ control: form.control, name: 'type' });
  const submit = form.handleSubmit((values) => save.mutate(values, { onSuccess: onSaved }));

  return (
    <>
      <FormError message={formError} />
      <SelectField
        control={form.control}
        name="type"
        label="Account type"
        options={TYPE_OPTIONS}
      />
      <FormField
        control={form.control}
        name="name"
        label="Account name"
        placeholder="For example, Salary account"
      />
      <FormField
        control={form.control}
        name="bank_name"
        label={needsBankName(type) ? 'Bank name' : 'Bank name (optional)'}
      />
      <FormField
        control={form.control}
        name="opening_balance"
        label="Opening balance (₹)"
        placeholder="0.00"
        // iOS's decimal pad has no minus key, which an overdrawn account needs.
        keyboardType={Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'numeric'}
      />
      <Button
        label={account ? 'Save changes' : 'Add account'}
        onPress={() => submit()}
        loading={save.isPending}
      />
    </>
  );
}
