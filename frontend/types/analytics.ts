import type { DateRange, IsoDate, Money } from '@/types/finance';

export type GroupBy = 'day' | 'week' | 'month';

export type Summary = {
  /** Today's balance of every account, whatever dates were asked for. */
  total_balance: Money;
  income: Money;
  expenses: Money;
  net_savings: Money;
};

export type CategoryAmount = {
  category_id: string;
  category_name: string;
  amount: Money;
  /** Percentage of the total, such as "33.4". */
  share: string;
  previous_amount: Money;
  change: Money;
};

export type CategoryBreakdown = {
  total: Money;
  previous_total: Money;
  previous_from: IsoDate;
  previous_to: IsoDate;
  /** Largest first. */
  items: CategoryAmount[];
};

export type Period = { period_start: IsoDate; period_end: IsoDate };
export type IncomeExpensePeriod = Period & { income: Money; expenses: Money };
export type TrendPeriod = Period & {
  expenses: Money;
  net_savings: Money;
  cumulative_savings: Money;
};
export type Trends = { average_expenses: Money; items: TrendPeriod[] };
export type SeriesParams = DateRange & { group_by: GroupBy };
