import { Text } from 'react-native';

import { SectionCard } from '@/components/ui/section-card';
import { SAVINGS, SPENDING, TrendChart } from '@/features/analytics/components/trend-chart';
import { useTrends } from '@/features/analytics/hooks';
import type { SeriesParams } from '@/services/analytics-service';
import { formatRange } from '@/utils/dates';
import { formatMoney } from '@/utils/money';

/** Spending and savings over the same periods. */
export function TrendCards({ series }: { series: SeriesParams }) {
  const query = useTrends(series);
  return (
    <>
      <SectionCard title="Spending trend" subtitle={formatRange(series)} query={query}>
        {({ items, average_expenses }) => (
          <>
            <TrendChart
              periods={items}
              groupBy={series.group_by}
              series={SPENDING}
              emptyMessage="No expenses in this time."
            />
            {Number(average_expenses) > 0 && (
              <Text className="text-sm text-ink-muted">
                Average per {series.group_by}: {formatMoney(average_expenses)}
              </Text>
            )}
          </>
        )}
      </SectionCard>
      <SectionCard title="Savings trend" subtitle={formatRange(series)} query={query}>
        {({ items }) => (
          <>
            <TrendChart
              periods={items}
              groupBy={series.group_by}
              series={SAVINGS}
              emptyMessage="No savings to show in this time."
            />
            {items.length > 0 && (
              <Text className="text-sm text-ink-muted">
                Saved over the whole time: {formatMoney(items[items.length - 1].cumulative_savings)}
              </Text>
            )}
          </>
        )}
      </SectionCard>
    </>
  );
}
