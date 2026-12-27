import { apiRequest } from '@/services/api-client';
import { queryString } from '@/services/query-string';
import type {
  CategoryBreakdown,
  GroupBy,
  IncomeExpensePeriod,
  Summary,
  Trends,
} from '@/types/analytics';
import type { DateRange } from '@/types/finance';

export type SeriesParams = DateRange & { group_by: GroupBy };

export const analyticsService = {
  summary: (range: DateRange) => apiRequest<Summary>(`/analytics/summary${queryString(range)}`),
  categoryBreakdown: (range: DateRange) =>
    apiRequest<CategoryBreakdown>(`/analytics/category-breakdown${queryString(range)}`),
  incomeExpense: (params: SeriesParams) =>
    apiRequest<{ items: IncomeExpensePeriod[] }>(
      `/analytics/income-expense${queryString(params)}`,
    ),
  trends: (params: SeriesParams) =>
    apiRequest<Trends>(`/analytics/trends${queryString(params)}`),
};
