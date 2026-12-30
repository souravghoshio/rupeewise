import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { View } from 'react-native';

import { colors } from '@/constants/theme';
import { AddTransactionButton } from '@/features/transactions/components/add-transaction-button';

type IconName = ComponentProps<typeof Ionicons>['name'];

const TABS: { name: string; title: string; icon: IconName; activeIcon: IconName }[] = [
  { name: 'index', title: 'Home', icon: 'home-outline', activeIcon: 'home' },
  {
    name: 'transactions',
    title: 'Transactions',
    icon: 'swap-vertical-outline',
    activeIcon: 'swap-vertical',
  },
  { name: 'accounts', title: 'Accounts', icon: 'wallet-outline', activeIcon: 'wallet' },
  { name: 'analytics', title: 'Analytics', icon: 'pie-chart-outline', activeIcon: 'pie-chart' },
  { name: 'profile', title: 'Profile', icon: 'person-outline', activeIcon: 'person' },
];

export default function TabsLayout() {
  return (
    <Tabs
      screenLayout={({ children, route }) => (
        <View className="flex-1">
          {children}
          {route.name !== 'profile' && <AddTransactionButton />}
        </View>
      )}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors['ink-muted'],
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line },
      }}
    >
      {TABS.map(({ name, title, icon, activeIcon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ size, focused }) => (
              <Ionicons
                name={focused ? activeIcon : icon}
                size={size}
                color={focused ? colors.primary : colors['ink-muted']}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
