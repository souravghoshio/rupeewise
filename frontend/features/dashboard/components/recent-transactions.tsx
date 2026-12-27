import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { QueryStatus } from '@/components/ui/query-status';
import { TransactionRow } from '@/features/transactions/components/transaction-row';
import { useRecentTransactions } from '@/features/transactions/hooks';
import type { DateRange } from '@/types/finance';
import { formatMonth } from '@/utils/dates';

/** The newest transactions of the chosen month. */
export function RecentTransactions({ range }: { range: DateRange }) {
  const { data, error, isPlaceholderData, refetch } = useRecentTransactions(range, 5);
  return (
    <View className="gap-3">
      <Text accessibilityRole="header" className="text-lg font-semibold text-ink">
        Recent transactions
      </Text>
      {!data && <QueryStatus error={error} onRetry={refetch} />}
      {data?.items.length === 0 && (
        <Text className="text-base text-ink-muted">
          Nothing recorded in {formatMonth(range.date_from)}.
        </Text>
      )}
      <View className={`gap-3 ${isPlaceholderData ? 'opacity-40' : ''}`}>
        {data?.items.map((transaction) => (
          <TransactionRow key={transaction.id} transaction={transaction} />
        ))}
      </View>
      <Button
        label="All transactions"
        variant="secondary"
        onPress={() => router.push('/transactions')}
      />
    </View>
  );
}
