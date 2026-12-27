import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { AuthScreen } from '@/features/auth/components/auth-screen';
import { AuthSwitchLink } from '@/features/auth/components/auth-switch-link';
import { useLogin } from '@/features/auth/hooks';
import { loginSchema } from '@/features/auth/schemas';
import { useFormApiErrors } from '@/hooks/use-form-api-errors';

export default function LoginScreen() {
  const login = useLogin();
  const form = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });
  const formError = useFormApiErrors(form, login.error);
  const submit = form.handleSubmit((values) => login.mutate(values));

  return (
    <AuthScreen
      title="Log in"
      error={formError}
      footer={
        <AuthSwitchLink question="New to RupeeWise?" action="Create an account" href="/register" />
      }
    >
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
        autoCapitalize="none"
        autoComplete="current-password"
        onSubmitEditing={() => submit()}
      />
      <Button label="Log in" onPress={() => submit()} loading={login.isPending} />
    </AuthScreen>
  );
}
