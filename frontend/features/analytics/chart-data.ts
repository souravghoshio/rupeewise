import type { GroupBy, Period } from '@/types/analytics';
import { formatDate, formatMonth, formatRange, MONTHS } from '@/utils/dates';

// Amounts become numbers here only to give a shape its size. Text always shows the exact amount.

export type Scale = { step: number; above: number; below: number };

/** Round axis steps (1, 2 or 5 times a power of ten) that cover every value and zero. */
export function niceScale(values: number[]): Scale {
  const top = Math.max(0, ...values);
  const bottom = Math.min(0, ...values);
  const rough = (top - bottom) / 4 || 1;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((n) => n * power).find((size) => size >= rough) ?? 10 * power;
  const below = Math.ceil(-bottom / step);
  return { step, above: Math.max(Math.ceil(top / step), below ? 0 : 1), below };
}

/** Short text for under a column: "Jan", "Jan 26" where years could be confused, or "15 Jan". */
export function periodTick(
  { period_start }: Period,
  groupBy: GroupBy,
  withYear: boolean,
): string {
  const month = MONTHS[Number(period_start.slice(5, 7)) - 1].slice(0, 3);
  if (groupBy === 'month') return withYear ? `${month} ${period_start.slice(2, 4)}` : month;
  return `${Number(period_start.slice(8))} ${month}`;
}

export function periodName({ period_start, period_end }: Period, groupBy: GroupBy): string {
  if (groupBy === 'month') return formatMonth(period_start);
  if (groupBy === 'day') return formatDate(period_start);
  return formatRange({ date_from: period_start, date_to: period_end });
}
