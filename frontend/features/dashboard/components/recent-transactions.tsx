import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { ListGroup } from '@/components/ui/list-group';
import { QueryStatus } from '@/components/ui/query-status';
import { TransactionRow } from '@/features/transactions/components/transaction-row';
import { useRecentTransactions } from '@/features/transactions/hooks';
import type { DateRange } from '@/types/finance';
import { formatMonth } from '@/utils/dates';

/** The newest transactions of the chosen month. */
export function RecentTransactions({ range }: { range: DateRange }) {
  const { data, error, isPlaceholderData, refetch } = useRecentTransactions(range, 5);
  return (
    <View className="gap-2">
      <View className="flex-row items-center justify-between">
        <Text accessibilityRole="header" className="text-lg font-semibold text-ink">
          Recent transactions
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="See all transactions"
          onPress={() => router.push('/transactions')}
          className="h-11 justify-center"
        >
          <Text className="text-base font-semibold text-secondary">See all</Text>
        </Pressable>
      </View>
      {!data && <QueryStatus error={error} onRetry={refetch} />}
      {data?.items.length === 0 && (
        <Text className="text-base text-ink-muted">
          Nothing recorded in {formatMonth(range.date_from)}.
        </Text>
      )}
      {data && data.items.length > 0 && (
        <View className={isPlaceholderData ? 'opacity-40' : ''}>
          <ListGroup>
            {data.items.map((transaction) => (
              <TransactionRow key={transaction.id} transaction={transaction} showDate />
            ))}
          </ListGroup>
        </View>
      )}
    </View>
  );
}
