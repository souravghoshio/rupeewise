import '../global.css';

import { QueryClientProvider } from '@tanstack/react-query';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { colors } from '@/constants/theme';
import { queryClient } from '@/services/query-client';
import { useSessionStore } from '@/store/session-store';

SplashScreen.preventAutoHideAsync();

/** Keeps the tabs behind a page that was opened straight from a link. */
export const unstable_settings = { anchor: '(tabs)' };

/** Pages that open on top of the tabs. Every page here needs a login. */
const PAGES = [
  'accounts/new',
  'accounts/[id]/index',
  'accounts/[id]/edit',
  'categories/index',
  'categories/new',
  'categories/[id]',
  'profile/edit',
  'receipts/scan',
  'transactions/new',
  'transactions/[id]/index',
  'transactions/[id]/edit',
  'transfers/index',
  'transfers/new',
];

export default function RootLayout() {
  const { isReady, token, restore } = useSessionStore();
  const isLoggedIn = token !== null;

  useEffect(() => {
    restore().finally(() => SplashScreen.hideAsync());
  }, [restore]);

  if (!isReady) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="dark" />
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
        <Stack.Protected guard={isLoggedIn}>
          <Stack.Screen name="(tabs)" />
          {PAGES.map((name) => (
            <Stack.Screen key={name} name={name} options={{ headerShown: true }} />
          ))}
        </Stack.Protected>
        <Stack.Protected guard={!isLoggedIn}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>
    </QueryClientProvider>
  );
}
