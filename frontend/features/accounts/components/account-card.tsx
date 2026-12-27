import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { colors } from '@/constants/theme';
import { ACCOUNT_TYPES } from '@/features/accounts/account-types';
import type { Account } from '@/types/finance';
import { formatMoney } from '@/utils/money';

export function AccountCard({ account }: { account: Account }) {
  const { label, icon } = ACCOUNT_TYPES[account.type];
  const isNegative = account.balance.startsWith('-');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${account.name}, balance ${formatMoney(account.balance)}`}
      onPress={() => router.push(`/accounts/${account.id}`)}
      className={`flex-row items-center gap-3 rounded-card border border-line bg-surface p-5 active:opacity-80 ${
        account.is_active ? '' : 'opacity-60'
      }`}
    >
      <View className="h-11 w-11 items-center justify-center rounded-full bg-mint">
        <Ionicons name={icon} size={22} color={colors.primary} />
      </View>
      <View className="flex-1">
        <Text numberOfLines={1} className="text-base font-semibold text-ink">
          {account.name}
        </Text>
        <Text numberOfLines={1} className="text-sm text-ink-muted">
          {account.bank_name ? `${account.bank_name} · ${label}` : label}
        </Text>
      </View>
      <Text className={`text-lg font-semibold ${isNegative ? 'text-danger' : 'text-ink'}`}>
        {formatMoney(account.balance)}
      </Text>
    </Pressable>
  );
}
