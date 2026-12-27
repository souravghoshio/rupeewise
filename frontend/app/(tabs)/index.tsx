import { router } from 'expo-router';
import { useState } from 'react';

import { EmptyState } from '@/components/ui/empty-state';
import { MonthPicker } from '@/components/ui/month-picker';
import { Screen } from '@/components/ui/screen';
import { useAccounts } from '@/features/accounts/hooks';
import { IncomeExpenseCard } from '@/features/analytics/components/income-expense-card';
import { SummaryCard } from '@/features/analytics/components/summary-card';
import { TopCategoriesCard } from '@/features/analytics/components/top-categories-card';
import { monthRange, monthSeries } from '@/features/analytics/ranges';
import { useCurrentUser } from '@/features/auth/hooks';
import { BalanceCard } from '@/features/dashboard/components/balance-card';
import { QuickActions } from '@/features/dashboard/components/quick-actions';
import { RecentTransactions } from '@/features/dashboard/components/recent-transactions';
import { startOfMonth, todayIso } from '@/utils/dates';

export default function HomeScreen() {
  const { data: user } = useCurrentUser();
  const { data: accounts } = useAccounts();
  const [month, setMonth] = useState(() => startOfMonth(todayIso()));
  const range = monthRange(month);

  return (
    <Screen title={user ? `Hello, ${user.full_name}` : 'Hello'}>
      <BalanceCard range={range} />
      <QuickActions />
      {accounts?.length === 0 ? (
        <EmptyState
          title="Start with an account"
          message="Add a bank account, cash or a wallet. Your income, spending and charts appear here once you record transactions."
          action={{ label: 'Add account', onPress: () => router.push('/accounts/new') }}
        />
      ) : (
        <>
          <MonthPicker value={month} onChange={setMonth} />
          <SummaryCard range={range} />
          <TopCategoriesCard title="Spending by category" range={range} />
          <IncomeExpenseCard series={monthSeries(month)} />
          <RecentTransactions range={range} />
        </>
      )}
    </Screen>
  );
}
