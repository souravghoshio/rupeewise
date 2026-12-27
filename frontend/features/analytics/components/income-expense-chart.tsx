import { BarChart } from 'react-native-gifted-charts';

import { colors } from '@/constants/theme';
import { ChartFrame, type ChartSeries } from '@/features/analytics/components/chart-frame';
import type { GroupBy, IncomeExpensePeriod } from '@/types/analytics';

const GAP = 2;

const SERIES: ChartSeries<IncomeExpensePeriod>[] = [
  { label: 'Income', color: colors.primary, amount: (period) => period.income },
  { label: 'Expenses', color: colors.danger, amount: (period) => period.expenses },
];

type IncomeExpenseChartProps = { periods: IncomeExpensePeriod[]; groupBy: GroupBy };

/** Income is always the left bar of a pair, so colour is not the only clue. */
export function IncomeExpenseChart({ periods, groupBy }: IncomeExpenseChartProps) {
  return (
    <ChartFrame
      periods={periods}
      groupBy={groupBy}
      series={SERIES}
      emptyMessage="No income or expenses in this time."
    >
      {({ slot, settings }) => {
        const barWidth = Math.max(2, Math.min(16, slot * 0.3));
        const between = slot - 2 * barWidth - GAP;
        return (
          <BarChart
            {...settings}
            data={[
              // Leads in with half a gap. The library's initialSpacing moves bars twice on the web.
              { value: 0, barWidth: 0.01, spacing: between / 2 },
              ...periods.flatMap((period) =>
                SERIES.map(({ color, amount }, index) => ({
                  value: Number(amount(period)),
                  frontColor: color,
                  spacing: index === 0 ? GAP : between,
                })),
              ),
            ]}
            barWidth={barWidth}
            initialSpacing={0}
            barBorderTopLeftRadius={Math.min(4, barWidth / 2)}
            barBorderTopRightRadius={Math.min(4, barWidth / 2)}
          />
        );
      }}
    </ChartFrame>
  );
}
