import type { Money } from '@/types/finance';

/** "-123456.50" becomes "-₹1,23,456.50". Works on the text, so large amounts stay exact. */
export function formatMoney(amount: Money): string {
  const negative = amount.startsWith('-');
  const [whole, paise = ''] = amount.replace('-', '').split('.');
  const lastThree = whole.slice(-3);
  const rest = whole.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',');
  const grouped = rest ? `${rest},${lastThree}` : lastThree;
  return `${negative ? '-' : ''}₹${grouped}.${paise.padEnd(2, '0')}`;
}

/** For chart axes, where space is short: 1500 is "₹1.5K", 250000 is "₹2.5L". */
export function formatShortMoney(amount: number): string {
  const size = Math.abs(amount);
  const [unit, suffix] =
    size >= 1e7 ? [1e7, 'Cr'] : size >= 1e5 ? [1e5, 'L'] : size >= 1e3 ? [1e3, 'K'] : [1, ''];
  return `${amount < 0 ? '-' : ''}₹${Number((size / unit).toFixed(2))}${suffix}`;
}

const PLAIN = /^\d+(\.\d*)?$/;
const WITH_COMMAS = /^\d{1,3}(,\d{2,3})*,\d{3}(\.\d*)?$/;

/**
 * Typed text to Money, or null if it is not an amount. "1,500" is accepted but
 * "10,50" is not, because it could mean 10.50 or 1050.
 */
export function parseMoney(text: string): Money | null {
  const trimmed = text.trim().replace(/^₹\s*/, '');
  if (!PLAIN.test(trimmed) && !WITH_COMMAS.test(trimmed)) return null;
  const [whole, paise = ''] = trimmed.replaceAll(',', '').split('.');
  const digits = whole.replace(/^0+(?=\d)/, '');
  if (digits.length > 12 || paise.length > 2) return null;
  return paise ? `${digits}.${paise}` : digits;
}

// The database keeps whole paise, so sums are exact. Everything else uses Money text.

export function toPaise(amount: Money): number {
  const match = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(amount);
  if (!match) throw new Error('Not an amount');
  const [, sign, whole, paise = ''] = match;
  const total = Number(whole) * 100 + Number(paise.padEnd(2, '0'));
  return sign && total ? -total : total;
}

export function fromPaise(paise: number): Money {
  const size = Math.abs(paise);
  const text = `${Math.floor(size / 100)}.${String(size % 100).padStart(2, '0')}`;
  return paise < 0 ? `-${text}` : text;
}
