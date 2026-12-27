import { ActivityIndicator, Text, View } from 'react-native';

import { QueryStatus } from '@/components/ui/query-status';
import { colors } from '@/constants/theme';
import { useSummary } from '@/features/analytics/hooks';
import type { DateRange } from '@/types/finance';
import { formatMoney } from '@/utils/money';

/** The balance is today's whatever month is chosen, so it needs no dimming while one loads. */
export function BalanceCard({ range }: { range: DateRange }) {
  const { data, error, refetch } = useSummary(range);
  if (!data && error) return <QueryStatus error={error} onRetry={refetch} />;
  return (
    <View accessible className="gap-1 rounded-card bg-primary p-5">
      <Text className="text-sm text-mint">Total balance today</Text>
      {data ? (
        <Text numberOfLines={1} adjustsFontSizeToFit className="text-4xl font-bold text-surface">
          {formatMoney(data.total_balance)}
        </Text>
      ) : (
        <ActivityIndicator className="h-10 self-start" color={colors.surface} />
      )}
      <Text className="text-sm text-mint">Across all accounts</Text>
    </View>
  );
}
