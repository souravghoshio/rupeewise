import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { FormField } from '@/components/ui/form-field';
import { useSaveProfile } from '@/features/profile/hooks';
import { requiredText } from '@/utils/form-schemas';

const profileSchema = z.object({ full_name: requiredText(100, 'Enter your name') });

type ProfileFormProps = { name?: string; submitLabel: string; onSaved?: () => void };

export function ProfileForm({ name = '', submitLabel, onSaved }: ProfileFormProps) {
  const save = useSaveProfile();
  const form = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { full_name: name },
  });
  const submit = form.handleSubmit((values) => save.mutate(values, { onSuccess: onSaved }));

  return (
    <>
      <FormError message={save.error?.message} />
      <FormField
        control={form.control}
        name="full_name"
        label="Your name"
        autoComplete="name"
        onSubmitEditing={() => submit()}
      />
      <Button label={submitLabel} onPress={() => submit()} loading={save.isPending} />
    </>
  );
}
