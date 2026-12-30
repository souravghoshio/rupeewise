import { beforeEach, describe, expect, test } from 'vitest';

import { previousRange, splitPeriods } from '@/utils/periods';

import { newPhone, type Phone } from './helpers';

// The same history and expected figures as backend/tests/test_analytics.py.

const JANUARY = { date_from: '2026-01-01', date_to: '2026-01-31' };

let phone: Phone;
beforeEach(async () => {
  phone = await newPhone();
});

describe('with entries from November to February', () => {
  let cashId: string;
  beforeEach(async () => {
    const bank = await phone.account({ type: 'SAVINGS', bank_name: 'SBI', opening_balance: '1000' });
    cashId = (await phone.account()).id;
    const spend = (amount: string, category: string, occurred_on: string) =>
      phone.entry(bank.id, amount, category, { occurred_on });
    const earn = (amount: string, occurred_on: string) =>
      phone.entry(bank.id, amount, 'Salary', { type: 'INCOME', occurred_on });
    await earn('500.00', '2025-11-30');
    await spend('40.00', 'Groceries', '2025-12-31');
    await spend('25.00', 'Movies', '2025-12-10');
    await earn('2000.10', '2026-01-01');
    await spend('100.10', 'Groceries', '2026-01-01');
    await spend('50.20', 'Food & Dining', '2026-01-15');
    await spend('300.00', 'Rent', '2026-01-31');
    await spend('7.00', 'Groceries', '2026-02-01');
    await phone.transfer(bank.id, cashId, '400');
  });

  test('the summary counts only the range and ignores transfers', async () => {
    const expected = {
      // 1000 + 2500.10 income - 522.30 expenses, over all time.
      total_balance: '2977.80',
      income: '2000.10',
      expenses: '450.30',
      net_savings: '1549.80',
    };
    expect(await phone.analyticsService.summary(JANUARY)).toEqual(expected);
    await phone.accountService.update(cashId, { is_active: false });
    expect(await phone.analyticsService.summary(JANUARY)).toEqual(expected);
  });

  test('the breakdown rolls subcategories up and compares with last month', async () => {
    const body = await phone.analyticsService.categoryBreakdown(JANUARY);
    expect(
      body.items.map((i) => [i.category_name, i.amount, i.share, i.previous_amount, i.change]),
    ).toEqual([
      ['Housing & Bills', '300.00', '66.6', '0.00', '300.00'],
      ['Food & Dining', '150.30', '33.4', '40.00', '110.30'],
      ['Entertainment', '0.00', '0.0', '25.00', '-25.00'],
    ]);
    expect(body).toMatchObject({
      total: '450.30',
      previous_total: '65.00',
      previous_from: '2025-12-01',
      previous_to: '2025-12-31',
    });
  });

  test('quiet months are zero, not missing', async () => {
    const { items } = await phone.analyticsService.incomeExpense({
      date_from: '2025-10-01', date_to: '2026-01-31', group_by: 'month',
    });
    expect(items.map((i) => [i.period_start, i.income, i.expenses])).toEqual([
      ['2025-10-01', '0.00', '0.00'],
      ['2025-11-01', '500.00', '0.00'],
      ['2025-12-01', '0.00', '65.00'],
      ['2026-01-01', '2000.10', '450.30'],
    ]);
  });

  test('weeks start on Monday and are cut at the range', async () => {
    // 1 January 2026 is a Thursday.
    const { items } = await phone.analyticsService.incomeExpense({
      date_from: '2026-01-01', date_to: '2026-01-20', group_by: 'week',
    });
    expect(items.map((i) => [i.period_start, i.period_end, i.expenses])).toEqual([
      ['2026-01-01', '2026-01-04', '100.10'],
      ['2026-01-05', '2026-01-11', '0.00'],
      ['2026-01-12', '2026-01-18', '50.20'],
      ['2026-01-19', '2026-01-20', '0.00'],
    ]);
  });

  test('trends by month and by day', async () => {
    const byMonth = await phone.analyticsService.trends({
      date_from: '2025-11-01', date_to: '2026-01-31', group_by: 'month',
    });
    expect(
      byMonth.items.map((i) => [i.expenses, i.net_savings, i.cumulative_savings]),
    ).toEqual([
      ['0.00', '500.00', '500.00'],
      ['65.00', '-65.00', '435.00'],
      ['450.30', '1549.80', '1984.80'],
    ]);
    expect(byMonth.average_expenses).toBe('171.77');

    const byDay = await phone.analyticsService.trends({ ...JANUARY, group_by: 'day' });
    expect(byDay.items).toHaveLength(31);
    expect(byDay.items.at(-1)).toMatchObject({
      period_start: '2026-01-31', period_end: '2026-01-31', cumulative_savings: '1549.80',
    });
  });
});

test('everything works before there is any data', async () => {
  const series = { ...JANUARY, group_by: 'month' as const };
  expect(Object.values(await phone.analyticsService.summary(JANUARY))).toEqual(Array(4).fill('0.00'));
  expect((await phone.analyticsService.categoryBreakdown(JANUARY)).items).toEqual([]);
  expect((await phone.analyticsService.trends(series)).average_expenses).toBe('0.00');
});

test.each([
  // A whole month, part of a month, a leap February, a quarter, a year, and any other range.
  ['2026-03-01', '2026-03-31', '2026-02-01', '2026-02-28'],
  ['2026-03-01', '2026-03-10', '2026-02-01', '2026-02-10'],
  ['2024-02-01', '2024-02-29', '2024-01-01', '2024-01-31'],
  ['2026-03-01', '2026-03-30', '2026-02-01', '2026-02-28'],
  ['2026-01-01', '2026-03-31', '2025-10-01', '2025-12-31'],
  ['2025-01-01', '2025-12-31', '2024-01-01', '2024-12-31'],
  ['2026-01-05', '2026-01-11', '2025-12-29', '2026-01-04'],
])('%s to %s is compared with %s to %s', (date_from, date_to, from, to) => {
  expect(previousRange({ date_from, date_to })).toEqual({ date_from: from, date_to: to });
});

test('periods cover a range without gaps', () => {
  const periods = splitPeriods({ date_from: '2024-02-28', date_to: '2024-03-02' }, 'day');
  expect(periods.map((period) => period.period_start)).toEqual([
    '2024-02-28', '2024-02-29', '2024-03-01', '2024-03-02',
  ]);
});
