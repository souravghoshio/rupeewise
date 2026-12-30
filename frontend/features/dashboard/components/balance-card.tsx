import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Text, View } from 'react-native';

import { QueryStatus } from '@/components/ui/query-status';
import { colors } from '@/constants/theme';
import { useSummary } from '@/features/analytics/hooks';
import type { DateRange, Money } from '@/types/finance';
import { formatMonth } from '@/utils/dates';
import { formatMoney } from '@/utils/money';

/** Today's total balance, and below it the income and expenses of the chosen month. */
export function BalanceCard({ range }: { range: DateRange }) {
  const { data, error, isPlaceholderData, refetch } = useSummary(range);
  if (!data) {
    return error ? (
      <QueryStatus error={error} onRetry={refetch} />
    ) : (
      <View className="h-52 items-center justify-center rounded-card bg-primary">
        <ActivityIndicator color={colors.surface} />
      </View>
    );
  }
  const { total_balance, income, expenses, net_savings } = data;
  const isOverspent = net_savings.startsWith('-');
  return (
    <View className="gap-4 rounded-card bg-primary p-5">
      <View accessible className="gap-1">
        <Text className="text-sm text-mint">Total balance today</Text>
        <Text numberOfLines={1} adjustsFontSizeToFit className="text-4xl font-bold text-surface">
          {formatMoney(total_balance)}
        </Text>
      </View>
      <View className={`gap-3 ${isPlaceholderData ? 'opacity-40' : ''}`}>
        <View className="flex-row gap-3">
          <Figure label="Income" icon="arrow-down" amount={income} />
          <Figure label="Expenses" icon="arrow-up" amount={expenses} />
        </View>
        <Text className="text-sm text-mint">
          {`${isOverspent ? 'Overspent' : 'Saved'} ${formatMoney(net_savings.replace('-', ''))} in ${formatMonth(range.date_from)}`}
        </Text>
      </View>
    </View>
  );
}

type FigureProps = { label: string; icon: 'arrow-down' | 'arrow-up'; amount: Money };

function Figure({ label, icon, amount }: FigureProps) {
  return (
    <View accessible className="flex-1 gap-1 rounded-field bg-secondary p-3">
      <View className="flex-row items-center gap-1">
        <Ionicons name={icon} size={14} color={colors.mint} />
        <Text className="text-sm text-mint">{label}</Text>
      </View>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        className="text-lg font-semibold text-surface"
      >
        {formatMoney(amount)}
      </Text>
    </View>
  );
}
