import { Text } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FormError } from '@/components/ui/form-error';
import { StackPage } from '@/components/ui/stack-page';
import { RestoreBackup } from '@/features/backup/components/restore-backup';
import { useBackupStatus, useExportCsv, useSaveBackup } from '@/features/backup/hooks';
import { formatTimestamp } from '@/utils/dates';
import { goBack } from '@/utils/navigation';

export default function BackupScreen() {
  const { data: status } = useBackupStatus();
  const save = useSaveBackup();
  const exportCsv = useExportCsv();
  return (
    <StackPage title="Backup and restore">
      <Card>
        <Text className="text-lg font-semibold text-ink">Keep a copy somewhere else</Text>
        <Text className="text-base leading-6 text-ink-muted">
          Your data is only on this phone. Make a backup file and keep it in Google Drive, so you
          can get everything back on a new phone. Your Gemini key is not in the file.
        </Text>
        <Text className="text-sm text-ink-muted">
          {status?.made_at
            ? `Last backup file: ${formatTimestamp(status.made_at)}`
            : 'No backup file made yet'}
        </Text>
        <FormError message={save.error?.message} />
        <Button label="Make a backup file" loading={save.isPending} onPress={() => save.mutate()} />
        <Text className="text-sm text-ink-muted">
          Anyone who can open the file can read it, so keep it somewhere private.
        </Text>
      </Card>
      <Card>
        <Text className="text-lg font-semibold text-ink">Get your data back</Text>
        <Text className="text-base leading-6 text-ink-muted">
          Choose a backup file from this phone or Google Drive. You see what is in it before
          anything changes.
        </Text>
        <RestoreBackup replacesData onRestored={() => goBack('/')} />
      </Card>
      <Card>
        <Text className="text-lg font-semibold text-ink">Open in a spreadsheet</Text>
        <Text className="text-base leading-6 text-ink-muted">
          Export all transactions as a CSV file for Excel or Google Sheets. It cannot be used to
          restore your data.
        </Text>
        <FormError message={exportCsv.error?.message} />
        <Button
          label="Export transactions"
          variant="secondary"
          loading={exportCsv.isPending}
          onPress={() => exportCsv.mutate()}
        />
      </Card>
    </StackPage>
  );
}
