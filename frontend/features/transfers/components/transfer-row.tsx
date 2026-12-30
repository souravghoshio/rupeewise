import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { IconCircle } from '@/components/ui/icon-circle';
import { Sheet } from '@/components/ui/sheet';
import { useDeleteTransfer } from '@/features/transfers/hooks';
import type { Transfer } from '@/types/finance';
import { formatDate } from '@/utils/dates';
import { formatMoney } from '@/utils/money';

/** One row of a ListGroup. Tapping it offers to delete the transfer. */
export function TransferRow({ transfer }: { transfer: Transfer }) {
  const [isOpen, setIsOpen] = useState(false);
  const remove = useDeleteTransfer(transfer.id);
  const title = `${transfer.from_account_name} to ${transfer.to_account_name}`;
  const amount = formatMoney(transfer.amount);
  const date = formatDate(transfer.occurred_on);
  const close = () => setIsOpen(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Transfer, ${title}, ${amount}, ${date}`}
        onPress={() => setIsOpen(true)}
        className="min-h-[68px] flex-row items-center gap-3 px-4 py-3 active:bg-background"
      >
        <IconCircle name="swap-horizontal" tone="plain" />
        <View className="flex-1">
          <Text className="text-base font-medium text-ink">{title}</Text>
          {transfer.description && (
            <Text numberOfLines={1} className="text-sm text-ink-muted">
              {transfer.description}
            </Text>
          )}
        </View>
        <View className="items-end">
          <Text className="text-base font-semibold text-ink">{amount}</Text>
          <Text className="text-sm text-ink-muted">{date}</Text>
        </View>
      </Pressable>
      <Sheet title={title} visible={isOpen} onClose={close}>
        <Text className="text-base leading-6 text-ink-muted">
          {`${amount} on ${date}. Deleting this transfer puts the money back in ${transfer.from_account_name}.`}
        </Text>
        <FormError message={remove.error?.message} />
        <Button
          label="Delete transfer"
          variant="danger"
          loading={remove.isPending}
          onPress={() => remove.mutate()}
        />
        <Button label="Close" variant="secondary" onPress={close} />
      </Sheet>
    </>
  );
}
