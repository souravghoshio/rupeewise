import '../global.css';

import { QueryClientProvider } from '@tanstack/react-query';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';

import { QueryStatus } from '@/components/ui/query-status';
import { colors } from '@/constants/theme';
import { LockGate } from '@/features/lock/components/lock-gate';
import { useProfile } from '@/features/profile/hooks';
import { queryClient } from '@/services/query-client';

void SplashScreen.preventAutoHideAsync();
const hideSplash = () => void SplashScreen.hideAsync();

/** Keeps the tabs behind a page that was opened straight from a link. */
export const unstable_settings = { anchor: '(tabs)' };

/** Pages that open on top of the tabs. */
const PAGES = [
  'accounts/new',
  'accounts/[id]/index',
  'accounts/[id]/edit',
  'categories/index',
  'categories/new',
  'categories/[id]',
  'profile/edit',
  'receipts/scan',
  'settings/backup',
  'settings/scanner',
  'transactions/new',
  'transactions/[id]/index',
  'transactions/[id]/edit',
  'transfers/index',
  'transfers/new',
];

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="dark" />
      <LockGate onReady={hideSplash}>
        <Pages />
      </LockGate>
    </QueryClientProvider>
  );
}

function Pages() {
  const { data: profile, error, refetch } = useProfile();
  if (profile === undefined) {
    return (
      <View className="flex-1 justify-center bg-background px-5">
        <QueryStatus error={error} onRetry={refetch} />
      </View>
    );
  }
  const isSetUp = profile !== null;
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        title: '',
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.primary,
        headerTitleStyle: { color: colors.ink },
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
      }}
    >
      <Stack.Protected guard={isSetUp}>
        <Stack.Screen name="(tabs)" />
        {PAGES.map((name) => (
          <Stack.Screen key={name} name={name} options={{ headerShown: true }} />
        ))}
      </Stack.Protected>
      <Stack.Protected guard={!isSetUp}>
        <Stack.Screen name="welcome" />
      </Stack.Protected>
    </Stack>
  );
}
