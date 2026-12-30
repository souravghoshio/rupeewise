import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Pressable, Switch, Text, View } from 'react-native';

import { FormError } from '@/components/ui/form-error';
import { ListGroup, ListRow } from '@/components/ui/list-group';
import { Screen } from '@/components/ui/screen';
import { colors } from '@/constants/theme';
import { useBackupStatus } from '@/features/backup/hooks';
import { useAppLock, useSetAppLock } from '@/features/lock/hooks';
import { useProfile } from '@/features/profile/hooks';
import { useScannerKey } from '@/features/receipts/key-hooks';
import { formatTimestamp } from '@/utils/dates';

export default function ProfileScreen() {
  const { data: profile } = useProfile();
  const { data: keyHint } = useScannerKey();
  const { data: backup } = useBackupStatus();
  const name = profile?.full_name ?? '';

  return (
    <Screen title="Profile">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name}, change name`}
        onPress={() => router.push('/profile/edit')}
        className="flex-row items-center gap-4 rounded-card border border-line bg-surface p-5 active:opacity-80"
      >
        <View className="h-14 w-14 items-center justify-center rounded-full bg-primary">
          <Text className="text-2xl font-bold text-surface">
            {[...name][0]?.toUpperCase()}
          </Text>
        </View>
        <View className="flex-1">
          <Text numberOfLines={1} className="text-lg font-semibold text-ink">
            {name}
          </Text>
          <Text className="text-sm text-ink-muted">Your data stays on this phone</Text>
        </View>
        <Ionicons name="pencil-outline" size={20} color={colors['ink-muted']} />
      </Pressable>

      <ListGroup title="Money">
        <ListRow
          icon="pricetags-outline"
          title="Categories"
          subtitle="Add, rename or delete"
          onPress={() => router.push('/categories')}
        />
        <ListRow
          icon="swap-horizontal"
          title="Transfers"
          subtitle="Between your own accounts"
          onPress={() => router.push('/transfers')}
        />
      </ListGroup>

      <ListGroup title="Settings">
        <ListRow
          icon="scan-outline"
          title="Bill scanner"
          subtitle={keyHint ? `Gemini key ending in ${keyHint}` : 'Add your Gemini API key'}
          onPress={() => router.push('/settings/scanner')}
        />
        <LockRow />
        <ListRow
          icon="cloud-upload-outline"
          title="Backup and restore"
          subtitle={
            backup?.made_at
              ? `Last backup: ${formatTimestamp(backup.made_at)}`
              : 'No backup file made yet'
          }
          onPress={() => router.push('/settings/backup')}
        />
      </ListGroup>

      <Text className="text-center text-sm text-ink-muted">
        RupeeWise {Constants.expoConfig?.version}
      </Text>
    </Screen>
  );
}

function LockRow() {
  const { data: lock } = useAppLock();
  const change = useSetAppLock();
  const isOn = !!lock && lock.is_available && lock.is_enabled;
  return (
    <>
      <ListRow
        icon="finger-print-outline"
        title="App lock"
        subtitle={
          lock && !lock.is_available
            ? 'Set a screen lock on your phone to use this'
            : 'Fingerprint or phone PIN'
        }
        trailing={
          <Switch
            accessibilityLabel="App lock"
            value={isOn}
            disabled={!lock?.is_available || change.isPending}
            onValueChange={(enabled) => change.mutate(enabled)}
            trackColor={{ false: colors.line, true: colors.secondary }}
            thumbColor={colors.surface}
          />
        }
      />
      {change.error && <FormError message={change.error.message} />}
    </>
  );
}
