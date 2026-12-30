import { getDb } from '@/database/connection';
import { accountRepository } from '@/repositories/account-repository';
import { transactionRepository } from '@/repositories/transaction-repository';
import type {
  CategoryBreakdown,
  IncomeExpensePeriod,
  Period,
  SeriesParams,
  Summary,
  Trends,
} from '@/types/analytics';
import type { DateRange } from '@/types/finance';
import { fromPaise, toPaise } from '@/utils/money';
import { periodStart, previousRange, splitPeriods } from '@/utils/periods';

// Transfers have their own table, so they are never counted as income or expenses.

const sum = (amounts: number[]) => amounts.reduce((total, amount) => total + amount, 0);

/** Paise for every period in the range. Those without entries are zero, not missing. */
async function series({ date_from, date_to, group_by }: SeriesParams) {
  const rows = await transactionRepository.totalsByPeriod(
    await getDb(),
    date_from,
    date_to,
    group_by,
  );
  const totals = new Map(rows.map((row) => [row.start, row]));
  return splitPeriods({ date_from, date_to }, group_by).map(
    (period): Period & { income: number; expense: number } => {
      const { income = 0, expense = 0 } =
        totals.get(periodStart(period.period_start, group_by)) ?? {};
      return { ...period, income, expense };
    },
  );
}

export const analyticsService = {
  async summary({ date_from, date_to }: DateRange): Promise<Summary> {
    const db = await getDb();
    const { income, expense } = await transactionRepository.totals(db, date_from, date_to);
    // Archived accounts count too: archiving hides an account, but its money still exists.
    const accounts = await accountRepository.list(db);
    return {
      total_balance: fromPaise(sum(accounts.map((account) => toPaise(account.balance)))),
      income: fromPaise(income),
      expenses: fromPaise(expense),
      net_savings: fromPaise(income - expense),
    };
  },

  /** Spending by top-level category, next to the same length of time before it. */
  async categoryBreakdown(range: DateRange): Promise<CategoryBreakdown> {
    const db = await getDb();
    const before = previousRange(range);
    const totals = ({ date_from, date_to }: DateRange) =>
      transactionRepository.totalsByCategory(db, date_from, date_to, 'EXPENSE');
    const current = await totals(range);
    const previous = await totals(before);

    const total = sum(current.map((row) => row.amount));
    const categories = new Map([...previous, ...current].map((row) => [row.id, row.name]));
    const rows = [...categories].map(([id, name]) => ({
      id,
      name,
      amount: current.find((row) => row.id === id)?.amount ?? 0,
      previous: previous.find((row) => row.id === id)?.amount ?? 0,
    }));
    rows.sort(
      (a, b) => b.amount - a.amount || b.previous - a.previous || (a.name < b.name ? -1 : 1),
    );
    return {
      total: fromPaise(total),
      previous_total: fromPaise(sum(previous.map((row) => row.amount))),
      previous_from: before.date_from,
      previous_to: before.date_to,
      items: rows.map((row) => ({
        category_id: row.id,
        category_name: row.name,
        amount: fromPaise(row.amount),
        share: (total ? Math.round((row.amount * 1000) / total) / 10 : 0).toFixed(1),
        previous_amount: fromPaise(row.previous),
        change: fromPaise(row.amount - row.previous),
      })),
    };
  },

  async incomeExpense(params: SeriesParams): Promise<{ items: IncomeExpensePeriod[] }> {
    const items = (await series(params)).map(({ income, expense, ...period }) => ({
      ...period,
      income: fromPaise(income),
      expenses: fromPaise(expense),
    }));
    return { items };
  },

  async trends(params: SeriesParams): Promise<Trends> {
    const periods = await series(params);
    let running = 0;
    const items = periods.map(({ income, expense, ...period }) => {
      running += income - expense;
      return {
        ...period,
        expenses: fromPaise(expense),
        net_savings: fromPaise(income - expense),
        cumulative_savings: fromPaise(running),
      };
    });
    const spent = sum(periods.map((period) => period.expense));
    return { average_expenses: fromPaise(Math.round(spent / (items.length || 1))), items };
  },
};
