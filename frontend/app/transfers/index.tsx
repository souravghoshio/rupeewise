import { router } from 'expo-router';

import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ListGroup } from '@/components/ui/list-group';
import { QueryStatus } from '@/components/ui/query-status';
import { StackPage } from '@/components/ui/stack-page';
import { TransferRow } from '@/features/transfers/components/transfer-row';
import { useTransfers } from '@/features/transfers/hooks';

export default function TransfersScreen() {
  const list = useTransfers();
  const transfers = list.data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <StackPage title="Transfers">
      {!list.data && <QueryStatus error={list.error} onRetry={list.refetch} />}
      {list.data && transfers.length === 0 && (
        <EmptyState
          title="No transfers yet"
          message="Move money between your own accounts, such as cash from an ATM. Transfers never count as income or expense."
        />
      )}
      {list.data && (
        <Button label="Transfer money" onPress={() => router.push('/transfers/new')} />
      )}
      {transfers.length > 0 && (
        <ListGroup>
          {transfers.map((transfer) => (
            <TransferRow key={transfer.id} transfer={transfer} />
          ))}
        </ListGroup>
      )}
      {list.hasNextPage && (
        <Button
          label="Show more"
          variant="secondary"
          loading={list.isFetchingNextPage}
          onPress={() => void list.fetchNextPage()}
        />
      )}
    </StackPage>
  );
}
