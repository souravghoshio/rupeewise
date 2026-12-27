import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { FormField } from '@/components/ui/form-field';
import { useUpdateProfile } from '@/features/auth/hooks';
import { profileSchema } from '@/features/auth/schemas';
import { useFormApiErrors } from '@/hooks/use-form-api-errors';
import type { User } from '@/types/auth';

export function ProfileForm({ user, onSaved }: { user: User; onSaved: () => void }) {
  const update = useUpdateProfile();
  const form = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { full_name: user.full_name },
  });
  const formError = useFormApiErrors(form, update.error);
  const submit = form.handleSubmit((values) => update.mutate(values, { onSuccess: onSaved }));

  return (
    <>
      <FormError message={formError} />
      <FormField
        control={form.control}
        name="full_name"
        label="Name"
        autoComplete="name"
        onSubmitEditing={() => submit()}
      />
      <Button label="Save changes" onPress={() => submit()} loading={update.isPending} />
    </>
  );
}
