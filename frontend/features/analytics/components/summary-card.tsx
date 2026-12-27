import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';

import { SectionCard } from '@/components/ui/section-card';
import { colors } from '@/constants/theme';
import { useSummary } from '@/features/analytics/hooks';
import type { DateRange, Money } from '@/types/finance';
import { formatRange } from '@/utils/dates';
import { formatMoney } from '@/utils/money';

export function SummaryCard({ range }: { range: DateRange }) {
  const query = useSummary(range);
  return (
    <SectionCard title="Summary" subtitle={formatRange(range)} query={query}>
      {({ income, expenses, net_savings }) => (
        <>
          <Row label="Income" amount={income} icon="arrow-down" color={colors.secondary} />
          <Row label="Expenses" amount={expenses} icon="arrow-up" color={colors.danger} />
          <View className="h-px bg-line" />
          <Row
            label="Net savings"
            amount={net_savings}
            icon="leaf-outline"
            color={colors.primary}
          />
        </>
      )}
    </SectionCard>
  );
}

type RowProps = {
  label: string;
  amount: Money;
  icon: 'arrow-down' | 'arrow-up' | 'leaf-outline';
  color: string;
};

function Row({ label, amount, icon, color }: RowProps) {
  return (
    <View accessible className="flex-row items-center gap-3">
      <Ionicons name={icon} size={20} color={color} />
      <Text className="flex-1 text-base text-ink-muted">{label}</Text>
      <Text
        className={`text-lg font-semibold ${amount.startsWith('-') ? 'text-danger' : 'text-ink'}`}
      >
        {formatMoney(amount)}
      </Text>
    </View>
  );
}
