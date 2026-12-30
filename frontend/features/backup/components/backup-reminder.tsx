import { router } from 'expo-router';

import { ListGroup, ListRow } from '@/components/ui/list-group';
import { useBackupStatus } from '@/features/backup/hooks';
import { formatTimestamp } from '@/utils/dates';

/** Appears once transactions have been without a backup for a week. */
export function BackupReminder() {
  const { data: status } = useBackupStatus();
  if (!status?.is_due) return null;
  return (
    <ListGroup>
      <ListRow
        icon="cloud-upload-outline"
        title="Back up your data"
        subtitle={
          status.made_at
            ? `Last backup: ${formatTimestamp(status.made_at)}`
            : 'This phone has the only copy'
        }
        onPress={() => router.push('/settings/backup')}
      />
    </ListGroup>
  );
}
