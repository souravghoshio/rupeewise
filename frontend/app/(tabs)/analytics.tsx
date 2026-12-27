import { useState } from 'react';

import { DatePicker } from '@/components/ui/date-picker';
import { MonthPicker } from '@/components/ui/month-picker';
import { Screen } from '@/components/ui/screen';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Stepper } from '@/components/ui/stepper';
import { CategoryComparisonCard } from '@/features/analytics/components/category-comparison-card';
import { IncomeExpenseCard } from '@/features/analytics/components/income-expense-card';
import { SummaryCard } from '@/features/analytics/components/summary-card';
import { TopCategoriesCard } from '@/features/analytics/components/top-categories-card';
import { TrendCards } from '@/features/analytics/components/trend-cards';
import {
  changeRange,
  customSeries,
  monthRange,
  monthSeries,
  weekRange,
  weekSeries,
} from '@/features/analytics/ranges';
import { addDays, formatRange, startOfMonth, startOfWeek, todayIso } from '@/utils/dates';

type Mode = 'MONTH' | 'WEEK' | 'CUSTOM';

const MODES: { value: Mode; label: string }[] = [
  { value: 'MONTH', label: 'Month' },
  { value: 'WEEK', label: 'Week' },
  { value: 'CUSTOM', label: 'Custom' },
];

export default function AnalyticsScreen() {
  const [mode, setMode] = useState<Mode>('MONTH');
  const [month, setMonth] = useState(() => startOfMonth(todayIso()));
  const [week, setWeek] = useState(() => startOfWeek(todayIso()));
  const [custom, setCustom] = useState(() => monthRange(todayIso()));

  const { range, series } = {
    MONTH: { range: monthRange(month), series: monthSeries(month) },
    WEEK: { range: weekRange(week), series: weekSeries(week) },
    CUSTOM: { range: custom, series: customSeries(custom) },
  }[mode];
  const nextWeek = addDays(week, 7);

  return (
    <Screen title="Analytics">
      <SegmentedControl label="Period" options={MODES} value={mode} onChange={setMode} />
      {mode === 'MONTH' && <MonthPicker value={month} onChange={setMonth} />}
      {mode === 'WEEK' && (
        <Stepper
          label={formatRange({ date_from: week, date_to: addDays(week, 6) })}
          onPrevious={() => setWeek(addDays(week, -7))}
          onNext={nextWeek <= todayIso() ? () => setWeek(nextWeek) : undefined}
        />
      )}
      {mode === 'CUSTOM' && (
        <>
          <DatePicker
            label="From"
            value={custom.date_from}
            onChange={(date_from) => setCustom(changeRange(custom, { date_from }))}
          />
          <DatePicker
            label="To (up to two years)"
            value={custom.date_to}
            onChange={(date_to) => setCustom(changeRange(custom, { date_to }))}
          />
        </>
      )}
      <SummaryCard range={range} />
      <TopCategoriesCard title="Top categories" range={range} />
      <CategoryComparisonCard range={range} />
      <IncomeExpenseCard series={series} />
      <TrendCards series={series} />
    </Screen>
  );
}
