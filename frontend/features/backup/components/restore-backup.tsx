import { Text } from 'react-native';

import { Button } from '@/components/ui/button';
import { DetailRow } from '@/components/ui/detail-row';
import { FormError } from '@/components/ui/form-error';
import { Sheet } from '@/components/ui/sheet';
import { useChooseBackup, useRestoreBackup } from '@/features/backup/hooks';
import { formatTimestamp } from '@/utils/dates';

type RestoreBackupProps = {
  /** Warns that what is on the phone now will be replaced. */
  replacesData?: boolean;
  onRestored?: () => void;
};

/** Picks a backup file, shows what is in it, and restores it after a yes. */
export function RestoreBackup({ replacesData = false, onRestored }: RestoreBackupProps) {
  const choose = useChooseBackup();
  const restore = useRestoreBackup();
  const backup = choose.data;
  const close = () => {
    choose.reset();
    restore.reset();
  };
  return (
    <>
      <FormError message={choose.error?.message} />
      <Button
        label="Restore from a backup file"
        variant="secondary"
        loading={choose.isPending}
        onPress={() => choose.mutate()}
      />
      <Sheet title="Restore this backup?" visible={!!backup} onClose={close}>
        {backup && (
          <>
            <DetailRow label="Made on" value={formatTimestamp(backup.made_at)} />
            <DetailRow label="Name" value={backup.full_name} />
            <DetailRow label="Accounts" value={String(backup.tables.accounts.length)} />
            <DetailRow label="Transactions" value={String(backup.tables.transactions.length)} />
          </>
        )}
        {replacesData && (
          <Text className="text-base leading-6 text-danger">
            This replaces everything in RupeeWise on this phone. Anything you added after this
            backup will be gone.
          </Text>
        )}
        <FormError message={restore.error?.message} />
        <Button
          label="Restore"
          variant={replacesData ? 'danger' : 'primary'}
          loading={restore.isPending}
          onPress={() => {
            if (!backup) return;
            restore.mutate(backup, {
              onSuccess: () => {
                close();
                onRestored?.();
              },
            });
          }}
        />
        <Button label="Cancel" variant="secondary" onPress={close} />
      </Sheet>
    </>
  );
}
