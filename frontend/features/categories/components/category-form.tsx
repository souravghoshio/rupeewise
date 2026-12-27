import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { FormField } from '@/components/ui/form-field';
import { useFormApiErrors } from '@/hooks/use-form-api-errors';
import { requiredText } from '@/utils/form-schemas';

const categorySchema = z.object({ name: requiredText(60, 'Enter a name') });

type CategoryFormProps = {
  name?: string;
  submitLabel: string;
  loading: boolean;
  error: Error | null;
  onSubmit: (name: string) => void;
};

export function CategoryForm({ name = '', submitLabel, ...props }: CategoryFormProps) {
  const form = useForm({ resolver: zodResolver(categorySchema), defaultValues: { name } });
  const formError = useFormApiErrors(form, props.error);
  const submit = form.handleSubmit((values) => props.onSubmit(values.name));
  return (
    <>
      <FormError message={formError} />
      <FormField
        control={form.control}
        name="name"
        label="Name"
        onSubmitEditing={() => submit()}
      />
      <Button label={submitLabel} onPress={() => submit()} loading={props.loading} />
    </>
  );
}
