import type { IsoDate } from '@/types/finance';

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

export const formatTimestamp = (timestamp: string) => formatDate(toIsoDate(new Date(timestamp)));
