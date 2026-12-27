import { z } from 'zod';

import { todayIso } from '@/utils/dates';
import { parseMoney } from '@/utils/money';

// These limits match backend/app/schemas/common.py, which has the final say.

export const positiveMoney = z.string().transform((text, context) => {
  const amount = parseMoney(text);
  if (amount && /[1-9]/.test(amount)) return amount;
  context.addIssue({ code: 'custom', message: 'Enter an amount above zero, such as 250.50' });
  return z.NEVER;
});

/** May be negative, for example an overdrawn account. Blank means zero. */
export const signedMoney = z.string().transform((text, context) => {
  const trimmed = text.trim() || '0';
  const negative = trimmed.startsWith('-');
  const amount = parseMoney(negative ? trimmed.slice(1) : trimmed);
  if (amount !== null) return negative ? `-${amount}` : amount;
  context.addIssue({ code: 'custom', message: 'Enter an amount, such as 1500.50' });
  return z.NEVER;
});

export const pastOrPresentDate = z
  .string()
  .min(1, 'Choose a date')
  .refine((date) => date <= todayIso(), 'Date cannot be in the future');

export const requiredChoice = (message: string) => z.string().min(1, message);

/** Blank becomes null, which clears the saved value. */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use at most ${max} characters`)
    .transform((text) => text || null);

export const requiredText = (max: number, message: string) =>
  z.string().trim().min(1, message).max(max, `Use at most ${max} characters`);
