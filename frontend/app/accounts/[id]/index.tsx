import { router, useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmButton } from '@/components/ui/confirm-button';
import { DetailRow } from '@/components/ui/detail-row';
import { FormError } from '@/components/ui/form-error';
import { ListGroup } from '@/components/ui/list-group';
import { QueryStatus } from '@/components/ui/query-status';
import { StackPage } from '@/components/ui/stack-page';
import { ACCOUNT_TYPES } from '@/features/accounts/account-types';
import { useAccount, useArchiveAccount, useDeleteAccount } from '@/features/accounts/hooks';
import { TransactionRow } from '@/features/transactions/components/transaction-row';
import { useTransactions } from '@/features/transactions/hooks';
import { TransferRow } from '@/features/transfers/components/transfer-row';
import { useTransfers } from '@/features/transfers/hooks';
import { formatTimestamp } from '@/utils/dates';
import { formatMoney } from '@/utils/money';
import { goBack } from '@/utils/navigation';

export default function AccountScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: account, error, refetch } = useAccount(id);
  const archive = useArchiveAccount(id);
  const remove = useDeleteAccount(id);

  if (!account) {
    return (
      <StackPage title="Account">
        <QueryStatus error={error} onRetry={refetch} />
      </StackPage>
    );
  }

  return (
    <StackPage title={account.name}>
      <Card>
        <Text className="text-sm text-ink-muted">Balance</Text>
        <Text className="text-3xl font-bold text-ink">{formatMoney(account.balance)}</Text>
        <DetailRow label="Type" value={ACCOUNT_TYPES[account.type].label} />
        {account.bank_name && <DetailRow label="Bank" value={account.bank_name} />}
        <DetailRow label="Opening balance" value={formatMoney(account.opening_balance)} />
        <DetailRow label="Added" value={formatTimestamp(account.created_at)} />
        <DetailRow label="Status" value={account.is_active ? 'Active' : 'Archived'} />
      </Card>
      {account.is_active && (
        <Button
          label="Add transaction"
          onPress={() =>
            router.push({ pathname: '/transactions/new', params: { account_id: id } })
          }
        />
      )}
      <Button
        label="Edit"
        variant="secondary"
        onPress={() => router.push(`/accounts/${id}/edit`)}
      />
      <AccountHistory accountId={id} />
      <FormError message={archive.error?.message} />
      <Button
        label={account.is_active ? 'Archive account' : 'Restore account'}
        variant="secondary"
        loading={archive.isPending}
        onPress={() => archive.mutate(account.is_active)}
      />
      <ConfirmButton
        label="Delete account"
        question="Only an account with no transactions or transfers can be deleted. Archive it to keep its history."
        loading={remove.isPending}
        error={remove.error}
        onConfirm={() => remove.mutate(undefined, { onSuccess: () => goBack('/accounts') })}
      />
    </StackPage>
  );
}

function AccountHistory({ accountId }: { accountId: string }) {
  const transactions = useTransactions({ account_id: accountId });
  const transfers = useTransfers({ account_id: accountId });
  const entries = transactions.data?.pages.flatMap((page) => page.items) ?? [];
  const moves = transfers.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <>
      <Text className="text-lg font-semibold text-ink">Transactions</Text>
      {!transactions.data && (
        <QueryStatus error={transactions.error} onRetry={transactions.refetch} />
      )}
      {transactions.data && entries.length === 0 && (
        <Text className="text-base text-ink-muted">None yet.</Text>
      )}
      {entries.length > 0 && (
        <ListGroup>
          {entries.map((transaction) => (
            <TransactionRow key={transaction.id} transaction={transaction} showDate />
          ))}
        </ListGroup>
      )}
      {transactions.hasNextPage && (
        <Button
          label="Show more transactions"
          variant="secondary"
          loading={transactions.isFetchingNextPage}
          onPress={() => void transactions.fetchNextPage()}
        />
      )}
      {!transfers.data && transfers.error && (
        <QueryStatus error={transfers.error} onRetry={transfers.refetch} />
      )}
      {moves.length > 0 && <Text className="text-lg font-semibold text-ink">Transfers</Text>}
      {moves.length > 0 && (
        <ListGroup>
          {moves.map((transfer) => (
            <TransferRow key={transfer.id} transfer={transfer} />
          ))}
        </ListGroup>
      )}
      {transfers.hasNextPage && (
        <Button
          label="Show more transfers"
          variant="secondary"
          loading={transfers.isFetchingNextPage}
          onPress={() => void transfers.fetchNextPage()}
        />
      )}
    </>
  );
}
