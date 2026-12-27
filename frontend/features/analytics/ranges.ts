import type { SeriesParams } from '@/services/analytics-service';
import type { DateRange, IsoDate } from '@/types/finance';
import { addDays, addMonths, fromIsoDate, startOfMonth, startOfWeek, todayIso } from '@/utils/dates';

/** How many months or weeks the charts look back over. */
const LOOK_BACK = 6;
/** Keeps a custom range to a number of columns that fits on a phone. */
const MAX_CUSTOM_DAYS = 731;

/** The API takes no future dates, so the current month or week stops at today. */
const upToToday = (date: IsoDate): IsoDate => (date > todayIso() ? todayIso() : date);

export const monthRange = (month: IsoDate): DateRange => ({
  date_from: startOfMonth(month),
  date_to: upToToday(addDays(addMonths(month, 1), -1)),
});

export const weekRange = (date: IsoDate): DateRange => ({
  date_from: startOfWeek(date),
  date_to: upToToday(addDays(startOfWeek(date), 6)),
});

/** The six months that end with this one. */
export const monthSeries = (month: IsoDate): SeriesParams => ({
  date_from: addMonths(month, 1 - LOOK_BACK),
  date_to: monthRange(month).date_to,
  group_by: 'month',
});

/** The six weeks that end with this one. */
export const weekSeries = (date: IsoDate): SeriesParams => ({
  date_from: addDays(startOfWeek(date), -7 * (LOOK_BACK - 1)),
  date_to: weekRange(date).date_to,
  group_by: 'week',
});

/** Splits a custom range into days, weeks or months, whichever stays readable. */
export function customSeries(range: DateRange): SeriesParams {
  const days =
    Math.round(
      (fromIsoDate(range.date_to).getTime() - fromIsoDate(range.date_from).getTime()) / 86_400_000,
    ) + 1;
  return { ...range, group_by: days <= 14 ? 'day' : days <= 112 ? 'week' : 'month' };
}

/** Changes one end of a range. The other end follows if the range would be backwards or too long. */
export function changeRange(range: DateRange, change: Partial<DateRange>): DateRange {
  const { date_from, date_to } = { ...range, ...change };
  if (change.date_from) {
    const latest = upToToday(addDays(date_from, MAX_CUSTOM_DAYS - 1));
    return { date_from, date_to: date_to < date_from ? date_from : min(date_to, latest) };
  }
  const earliest = addDays(date_to, 1 - MAX_CUSTOM_DAYS);
  return { date_from: date_from > date_to ? date_to : max(date_from, earliest), date_to };
}

const min = (a: IsoDate, b: IsoDate) => (a < b ? a : b);
const max = (a: IsoDate, b: IsoDate) => (a > b ? a : b);
