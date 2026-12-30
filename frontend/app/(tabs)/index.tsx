import { router } from 'expo-router';
import { useState } from 'react';

import { EmptyState } from '@/components/ui/empty-state';
import { MonthPicker } from '@/components/ui/month-picker';
import { Screen } from '@/components/ui/screen';
import { useAccounts } from '@/features/accounts/hooks';
import { IncomeExpenseCard } from '@/features/analytics/components/income-expense-card';
import { TopCategoriesCard } from '@/features/analytics/components/top-categories-card';
import { monthRange, monthSeries } from '@/features/analytics/ranges';
import { BackupReminder } from '@/features/backup/components/backup-reminder';
import { BalanceCard } from '@/features/dashboard/components/balance-card';
import { QuickActions } from '@/features/dashboard/components/quick-actions';
import { RecentTransactions } from '@/features/dashboard/components/recent-transactions';
import { useProfile } from '@/features/profile/hooks';
import { startOfMonth, todayIso } from '@/utils/dates';

export default function HomeScreen() {
  const { data: profile } = useProfile();
  const { data: accounts } = useAccounts();
  const [month, setMonth] = useState(() => startOfMonth(todayIso()));
  const range = monthRange(month);

  return (
    <Screen title={`Hello, ${profile?.full_name.split(' ')[0] ?? ''}`}>
      <BackupReminder />
      {accounts?.length === 0 ? (
        <EmptyState
          title="Start with an account"
          message="Add a bank account, cash or a wallet with the money in it today. Then record what you earn and spend."
          action={{ label: 'Add account', onPress: () => router.push('/accounts/new') }}
        />
      ) : (
        <>
          <MonthPicker value={month} onChange={setMonth} />
          <BalanceCard range={range} />
          <QuickActions />
          <RecentTransactions range={range} />
          <TopCategoriesCard title="Spending by category" range={range} />
          <IncomeExpenseCard series={monthSeries(month)} />
        </>
      )}
    </Screen>
  );
}
