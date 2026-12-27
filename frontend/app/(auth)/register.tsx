import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { AuthScreen } from '@/features/auth/components/auth-screen';
import { AuthSwitchLink } from '@/features/auth/components/auth-switch-link';
import { useRegister } from '@/features/auth/hooks';
import { registerSchema } from '@/features/auth/schemas';
import { useFormApiErrors } from '@/hooks/use-form-api-errors';

export default function RegisterScreen() {
  const register = useRegister();
  const form = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { full_name: '', email: '', password: '' },
  });
  const formError = useFormApiErrors(form, register.error);
  const submit = form.handleSubmit((values) => register.mutate(values));

  return (
    <AuthScreen
      title="Create your account"
      error={formError}
      footer={<AuthSwitchLink question="Already registered?" action="Log in" href="/login" />}
    >
      <FormField control={form.control} name="full_name" label="Name" autoComplete="name" />
      <FormField
        control={form.control}
        name="email"
        label="Email"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
      />
      <FormField
        control={form.control}
        name="password"
        label="Password"
        password
        placeholder="At least 8 characters"
        autoCapitalize="none"
        autoComplete="new-password"
        onSubmitEditing={() => submit()}
      />
      <Button label="Create account" onPress={() => submit()} loading={register.isPending} />
    </AuthScreen>
  );
}
