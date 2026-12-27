import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { QueryStatus } from '@/components/ui/query-status';
import { Screen } from '@/components/ui/screen';
import { AccountCard } from '@/features/accounts/components/account-card';
import { useAccounts } from '@/features/accounts/hooks';

const addAccount = { label: 'Add account', onPress: () => router.push('/accounts/new') };

export default function AccountsScreen() {
  const { data: accounts, error, refetch } = useAccounts();
  const active = accounts?.filter((account) => account.is_active) ?? [];
  const archived = accounts?.filter((account) => !account.is_active) ?? [];

  return (
    <Screen title="Accounts">
      {!accounts && <QueryStatus error={error} onRetry={refetch} />}
      {accounts?.length === 0 && (
        <EmptyState
          title="No accounts yet"
          message="Add your bank accounts, cash and wallets. You enter everything yourself, and RupeeWise never asks for a bank login, card PIN or OTP."
          action={addAccount}
        />
      )}
      {active.map((account) => (
        <AccountCard key={account.id} account={account} />
      ))}
      {accounts && accounts.length > 0 && (
        <View className="gap-3">
          <Button {...addAccount} variant="secondary" />
          {active.length > 1 && (
            <Button
              label="Transfer money"
              variant="secondary"
              onPress={() => router.push('/transfers/new')}
            />
          )}
          {accounts.length > 1 && (
            <Button
              label="Transfer history"
              variant="secondary"
              onPress={() => router.push('/transfers')}
            />
          )}
        </View>
      )}
      {archived.length > 0 && (
        <>
          <Text className="text-sm font-semibold text-ink-muted">Archived</Text>
          {archived.map((account) => (
            <AccountCard key={account.id} account={account} />
          ))}
        </>
      )}
    </Screen>
  );
}
