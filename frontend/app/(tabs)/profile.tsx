import { router } from 'expo-router';
import { ActivityIndicator, Text } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { colors } from '@/constants/theme';
import { useCurrentUser, useSignOut } from '@/features/auth/hooks';

export default function ProfileScreen() {
  const { data: user, error, isPending, refetch } = useCurrentUser();
  const signOut = useSignOut();

  return (
    <Screen title="Profile">
      <Card>
        {isPending && <ActivityIndicator color={colors.primary} />}
        {user && (
          <>
            <Text className="text-lg font-semibold text-ink">{user.full_name}</Text>
            <Text className="text-base text-ink-muted">{user.email}</Text>
          </>
        )}
        {error && !user && (
          <>
            <Text className="text-base text-danger">{error.message}</Text>
            <Button label="Try again" variant="secondary" onPress={() => refetch()} />
          </>
        )}
      </Card>
      {user && (
        <Button
          label="Change name"
          variant="secondary"
          onPress={() => router.push('/profile/edit')}
        />
      )}
      <Button
        label="Manage categories"
        variant="secondary"
        onPress={() => router.push('/categories')}
      />
      <Button label="Log out" variant="secondary" onPress={signOut} />
    </Screen>
  );
}
