import type { DateRange, IsoDate } from '@/types/finance';

export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December',
];

/** Uses the phone's own calendar day. toISOString() would give yesterday early in the morning. */
export function toIsoDate(date: Date): IsoDate {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export const todayIso = () => toIsoDate(new Date());

/** "2026-01-15" becomes "15 Jan 2026". */
export function formatDate(date: IsoDate): string {
  const [year, month, day] = date.split('-').map(Number);
  return `${day} ${MONTHS[month - 1].slice(0, 3)} ${year}`;
}

/** Local midnight, so stepping by days or months never slips into the day before. */
export function fromIsoDate(date: IsoDate): Date {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(date: IsoDate, days: number): IsoDate {
  const next = fromIsoDate(date);
  next.setDate(next.getDate() + days);
  return toIsoDate(next);
}

export const startOfMonth = (date: IsoDate): IsoDate => `${date.slice(0, 8)}01`;

/** The first day of the month that is `months` away. */
export function addMonths(date: IsoDate, months: number): IsoDate {
  const [year, month] = date.split('-').map(Number);
  return toIsoDate(new Date(year, month - 1 + months, 1));
}

/** Weeks start on Monday, as they do in the API. */
export const startOfWeek = (date: IsoDate): IsoDate =>
  addDays(date, -((fromIsoDate(date).getDay() + 6) % 7));

/** "2026-01-15" becomes "January 2026". */
export const formatMonth = (date: IsoDate) =>
  `${MONTHS[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`;

/** "1 – 15 Jan 2026", leaving out whatever both dates share. */
export function formatRange({ date_from, date_to }: DateRange): string {
  if (date_from === date_to) return formatDate(date_from);
  const [day, month, year] = formatDate(date_from).split(' ');
  if (date_from.slice(0, 7) === date_to.slice(0, 7)) return `${day} – ${formatDate(date_to)}`;
  if (year === date_to.slice(0, 4)) return `${day} ${month} – ${formatDate(date_to)}`;
  return `${formatDate(date_from)} – ${formatDate(date_to)}`;
}

export const formatTimestamp = (timestamp: string) => formatDate(toIsoDate(new Date(timestamp)));
