import { SectionCard } from '@/components/ui/section-card';
import { IncomeExpenseChart } from '@/features/analytics/components/income-expense-chart';
import { useIncomeExpense } from '@/features/analytics/hooks';
import type { SeriesParams } from '@/services/analytics-service';
import { formatRange } from '@/utils/dates';

export function IncomeExpenseCard({ series }: { series: SeriesParams }) {
  const query = useIncomeExpense(series);
  return (
    <SectionCard title="Income and expenses" subtitle={formatRange(series)} query={query}>
      {({ items }) => <IncomeExpenseChart periods={items} groupBy={series.group_by} />}
    </SectionCard>
  );
}
