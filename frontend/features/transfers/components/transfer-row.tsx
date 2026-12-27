import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';

import { colors } from '@/constants/theme';
import type { Transfer } from '@/types/finance';
import { formatDate } from '@/utils/dates';
import { formatMoney } from '@/utils/money';

export function TransferRow({ transfer }: { transfer: Transfer }) {
  return (
    <View className="flex-row items-center gap-3 rounded-card border border-line bg-surface p-4">
      <View className="h-10 w-10 items-center justify-center rounded-full bg-background">
        <Ionicons name="swap-horizontal" size={20} color={colors.primary} />
      </View>
      <View className="flex-1">
        <Text className="text-base font-medium text-ink">
          {transfer.from_account_name} to {transfer.to_account_name}
        </Text>
        {transfer.description && (
          <Text numberOfLines={1} className="text-sm text-ink-muted">
            {transfer.description}
          </Text>
        )}
      </View>
      <View className="items-end">
        <Text className="text-base font-semibold text-ink">{formatMoney(transfer.amount)}</Text>
        <Text className="text-sm text-ink-muted">{formatDate(transfer.occurred_on)}</Text>
      </View>
    </View>
  );
}
