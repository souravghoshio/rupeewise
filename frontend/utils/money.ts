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

const PLAIN = /^\d+(\.\d*)?$/;
const WITH_COMMAS = /^\d{1,3}(,\d{2,3})*,\d{3}(\.\d*)?$/;

/**
 * Typed text to the API's format, or null if it is not an amount. "1,500" is accepted but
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
