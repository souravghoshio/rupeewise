import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { colors } from '@/constants/theme';
import type { Transaction } from '@/types/finance';
import { formatDate } from '@/utils/dates';
import { formatMoney } from '@/utils/money';

/** Credits and debits differ by sign, arrow and colour, so colour is never the only clue. */
export function TransactionRow({ transaction }: { transaction: Transaction }) {
  const isIncome = transaction.type === 'INCOME';
  const title = transaction.merchant ?? transaction.description ?? transaction.category_name;
  const amount = `${isIncome ? '+' : '-'}${formatMoney(transaction.amount)}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${isIncome ? 'Income' : 'Expense'}, ${title}, ${formatMoney(transaction.amount)}, ${formatDate(transaction.occurred_on)}`}
      onPress={() => router.push(`/transactions/${transaction.id}`)}
      className="flex-row items-center gap-3 rounded-card border border-line bg-surface p-4 active:opacity-80"
    >
      <View
        className={`h-10 w-10 items-center justify-center rounded-full ${
          isIncome ? 'bg-mint' : 'bg-background'
        }`}
      >
        <Ionicons
          name={isIncome ? 'arrow-down' : 'arrow-up'}
          size={20}
          color={isIncome ? colors.secondary : colors.danger}
        />
      </View>
      <View className="flex-1">
        <Text numberOfLines={1} className="text-base font-medium text-ink">
          {title}
        </Text>
        <Text numberOfLines={1} className="text-sm text-ink-muted">
          {transaction.category_name} · {transaction.account_name}
        </Text>
      </View>
      <View className="items-end">
        <Text
          className={`text-base font-semibold ${isIncome ? 'text-secondary' : 'text-danger'}`}
        >
          {amount}
        </Text>
        <Text className="text-sm text-ink-muted">{formatDate(transaction.occurred_on)}</Text>
      </View>
    </Pressable>
  );
}
