import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { IconCircle } from '@/components/ui/icon-circle';
import { categoryIcon } from '@/features/categories/icons';
import type { Transaction } from '@/types/finance';
import { formatDate } from '@/utils/dates';
import { formatMoney } from '@/utils/money';

type TransactionRowProps = {
  transaction: Transaction;
  /** Leave out where the date is already written above the row. */
  showDate?: boolean;
};

/** One row of a ListGroup. Income and expenses differ by sign and colour. */
export function TransactionRow({ transaction, showDate = false }: TransactionRowProps) {
  const isIncome = transaction.type === 'INCOME';
  const title = transaction.merchant ?? transaction.description ?? transaction.category_name;
  const date = formatDate(transaction.occurred_on);
  const amount = formatMoney(transaction.amount);
  const details = [
    title === transaction.category_name
      ? transaction.parent_category_name
      : transaction.category_name,
    transaction.account_name,
  ];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${isIncome ? 'Income' : 'Expense'}, ${title}, ${amount}, ${date}`}
      onPress={() => router.push(`/transactions/${transaction.id}`)}
      className="min-h-[68px] flex-row items-center gap-3 px-4 py-3 active:bg-background"
    >
      <IconCircle
        name={categoryIcon(transaction.parent_category_id ?? transaction.category_id)}
        tone={isIncome ? 'mint' : 'plain'}
      />
      <View className="flex-1">
        <Text numberOfLines={1} className="text-base font-medium text-ink">
          {title}
        </Text>
        <Text numberOfLines={1} className="text-sm text-ink-muted">
          {details.filter(Boolean).join(' · ')}
        </Text>
      </View>
      <View className="items-end">
        <Text
          className={`text-base font-semibold ${isIncome ? 'text-secondary' : 'text-danger'}`}
        >
          {isIncome ? '+' : '-'}
          {amount}
        </Text>
        {showDate && <Text className="text-sm text-ink-muted">{date}</Text>}
      </View>
    </Pressable>
  );
}
