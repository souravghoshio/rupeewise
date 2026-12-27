import { useState } from 'react';
import { Text } from 'react-native';

import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { Sheet } from '@/components/ui/sheet';

type ConfirmButtonProps = {
  label: string;
  question: string;
  onConfirm: () => void;
  loading: boolean;
  error: Error | null;
};

/** A destructive action that asks first and keeps any failure next to the question. */
export function ConfirmButton(props: ConfirmButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button label={props.label} variant="danger" onPress={() => setIsOpen(true)} />
      <Sheet title={props.label} visible={isOpen} onClose={() => setIsOpen(false)}>
        <Text className="text-base leading-6 text-ink-muted">{props.question}</Text>
        <FormError message={props.error?.message} />
        <Button
          label={`Yes, ${props.label.toLowerCase()}`}
          variant="danger"
          loading={props.loading}
          onPress={props.onConfirm}
        />
        <Button label="Cancel" variant="secondary" onPress={() => setIsOpen(false)} />
      </Sheet>
    </>
  );
}
