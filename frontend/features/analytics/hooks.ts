import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { analyticsService } from '@/services/analytics-service';
import type { SeriesParams } from '@/types/analytics';
import type { DateRange } from '@/types/finance';

// The last figures stay on screen, dimmed by SectionCard, while another period loads.

export function useSummary(range: DateRange) {
  return useQuery({
    queryKey: ['analytics', 'summary', range],
    queryFn: () => analyticsService.summary(range),
    placeholderData: keepPreviousData,
  });
}

export function useCategoryBreakdown(range: DateRange) {
  return useQuery({
    queryKey: ['analytics', 'category-breakdown', range],
    queryFn: () => analyticsService.categoryBreakdown(range),
    placeholderData: keepPreviousData,
  });
}

export function useIncomeExpense(params: SeriesParams) {
  return useQuery({
    queryKey: ['analytics', 'income-expense', params],
    queryFn: () => analyticsService.incomeExpense(params),
    placeholderData: keepPreviousData,
  });
}

export function useTrends(params: SeriesParams) {
  return useQuery({
    queryKey: ['analytics', 'trends', params],
    queryFn: () => analyticsService.trends(params),
    placeholderData: keepPreviousData,
  });
}
