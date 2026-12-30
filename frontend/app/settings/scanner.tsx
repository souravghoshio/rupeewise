import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Linking, Text } from 'react-native';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmButton } from '@/components/ui/confirm-button';
import { FormError } from '@/components/ui/form-error';
import { FormField } from '@/components/ui/form-field';
import { StackPage } from '@/components/ui/stack-page';
import {
  useRemoveScannerKey,
  useSaveScannerKey,
  useScannerKey,
} from '@/features/receipts/key-hooks';

const keySchema = z.object({
  key: z
    .string()
    .trim()
    .min(1, 'Paste your key')
    .max(500, 'This is too long to be a key')
    .regex(/^[\x21-\x7e]*$/, 'A key has no spaces or special letters'),
});

export default function ScannerSettingsScreen() {
  const { data: hint } = useScannerKey();
  const save = useSaveScannerKey();
  const remove = useRemoveScannerKey();
  const form = useForm({ resolver: zodResolver(keySchema), defaultValues: { key: '' } });
  const submit = form.handleSubmit(({ key }) =>
    save.mutate(key, { onSuccess: () => form.reset() }),
  );

  return (
    <StackPage title="Bill scanner">
      <Card>
        <Text className="text-lg font-semibold text-ink">
          {hint ? `Ready. Your key ends in ${hint}` : 'Add your Gemini API key'}
        </Text>
        <Text className="text-base leading-6 text-ink-muted">
          The scanner uses Google Gemini with your own free key. Create one in Google AI Studio,
          copy it, and paste it below.
        </Text>
        <Button
          label="Open Google AI Studio"
          variant="secondary"
          onPress={() => void Linking.openURL('https://aistudio.google.com/apikey')}
        />
      </Card>
      <FormError message={save.error?.message} />
      <FormField
        control={form.control}
        name="key"
        label={hint ? 'New Gemini API key' : 'Gemini API key'}
        placeholder="Paste your key"
        secret
        autoCapitalize="none"
        autoComplete="off"
        autoCorrect={false}
        onSubmitEditing={() => submit()}
      />
      <Button label="Check and save" onPress={() => submit()} loading={save.isPending} />
      {hint && (
        <ConfirmButton
          label="Remove key"
          question="Bill scanning stops until you add a key again. The key itself keeps working; delete it in Google AI Studio to switch it off."
          loading={remove.isPending}
          error={remove.error}
          onConfirm={() => remove.mutate()}
        />
      )}
      <Card>
        <Text className="text-base font-semibold text-ink">Keeping your key safe</Text>
        <Text className="text-sm leading-5 text-ink-muted">
          The key is encrypted on this phone and sent only to Google. It is not in your backup
          file. Leave billing off for it in Google AI Studio, so nobody can spend money with it. If
          you lose your phone, delete the key there.
        </Text>
      </Card>
    </StackPage>
  );
}
