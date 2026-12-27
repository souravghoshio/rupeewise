import { LineChart } from 'react-native-gifted-charts';

import { colors } from '@/constants/theme';
import { ChartFrame, type ChartSeries } from '@/features/analytics/components/chart-frame';
import type { GroupBy, TrendPeriod } from '@/types/analytics';

export const SPENDING: ChartSeries<TrendPeriod> = {
  label: 'Expenses',
  color: colors.danger,
  amount: (period) => period.expenses,
};

export const SAVINGS: ChartSeries<TrendPeriod> = {
  label: 'Net savings',
  color: colors.secondary,
  amount: (period) => period.net_savings,
};

type TrendChartProps = {
  periods: TrendPeriod[];
  groupBy: GroupBy;
  series: ChartSeries<TrendPeriod>;
  emptyMessage: string;
};

export function TrendChart({ periods, groupBy, series, emptyMessage }: TrendChartProps) {
  return (
    <ChartFrame periods={periods} groupBy={groupBy} series={[series]} emptyMessage={emptyMessage}>
      {({ slot, settings }) => (
        <LineChart
          {...settings}
          data={periods.map((period) => ({ value: Number(series.amount(period)) }))}
          spacing={slot}
          initialSpacing={slot / 2}
          color={series.color}
          thickness={2}
          dataPointsColor={series.color}
          dataPointsRadius={Math.min(4, slot / 4)}
        />
      )}
    </ChartFrame>
  );
}
