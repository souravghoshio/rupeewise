import type { GroupBy, Period } from '@/types/analytics';
import type { DateRange, IsoDate } from '@/types/finance';
import { addDays, addMonths, fromIsoDate, startOfMonth, startOfWeek } from '@/utils/dates';

const endOfMonth = (date: IsoDate) => addDays(addMonths(date, 1), -1);

/** The first day of the month, week or day that a date belongs to. */
export function periodStart(date: IsoDate, groupBy: GroupBy): IsoDate {
  if (groupBy === 'month') return startOfMonth(date);
  return groupBy === 'week' ? startOfWeek(date) : date;
}

function periodEnd(date: IsoDate, groupBy: GroupBy): IsoDate {
  if (groupBy === 'month') return endOfMonth(date);
  return groupBy === 'week' ? addDays(startOfWeek(date), 6) : date;
}

/** Every period of a range, cut off at both ends of it. */
export function splitPeriods({ date_from, date_to }: DateRange, groupBy: GroupBy): Period[] {
  const periods: Period[] = [];
  for (let start = date_from; start <= date_to; ) {
    const end = periodEnd(start, groupBy);
    const period_end = end < date_to ? end : date_to;
    periods.push({ period_start: start, period_end });
    start = addDays(period_end, 1);
  }
  return periods;
}

/** The same day of an earlier month, or that month's last day if it is shorter. */
function monthsBack(date: IsoDate, months: number): IsoDate {
  const last = endOfMonth(addMonths(date, -months));
  const day = Math.min(Number(date.slice(8)), Number(last.slice(8)));
  return last.slice(0, 8) + String(day).padStart(2, '0');
}

/**
 * What to compare a range with. One that starts on the 1st is compared by calendar month: all of
 * March with all of February, and 1-10 March with 1-10 February. Any other range is compared with
 * the same number of days just before it.
 */
export function previousRange({ date_from, date_to }: DateRange): DateRange {
  const start = fromIsoDate(date_from);
  const end = fromIsoDate(date_to);
  if (start.getDate() === 1) {
    const months =
      (end.getFullYear() - start.getFullYear()) * 12 + end.getMonth() - start.getMonth() + 1;
    const previousEnd = monthsBack(date_to, months);
    return {
      date_from: monthsBack(date_from, months),
      date_to: date_to === endOfMonth(date_to) ? endOfMonth(previousEnd) : previousEnd,
    };
  }
  const days = Math.round((end.getTime() - start.getTime()) / 86_400_000);
  return { date_from: addDays(date_from, -days - 1), date_to: addDays(date_from, -1) };
}
