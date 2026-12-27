import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, Text, View } from 'react-native';

import { colors } from '@/constants/theme';

const ACTIONS: { label: string; icon: ComponentProps<typeof Ionicons>['name']; href: Href }[] = [
  { label: 'Add income', icon: 'arrow-down', href: '/transactions/new?type=INCOME' },
  { label: 'Add expense', icon: 'arrow-up', href: '/transactions/new?type=EXPENSE' },
  { label: 'Add account', icon: 'wallet-outline', href: '/accounts/new' },
  { label: 'Scan bill', icon: 'scan-outline', href: '/receipts/scan' },
];

export function QuickActions() {
  return (
    <View className="flex-row gap-2">
      {ACTIONS.map(({ label, icon, href }) => (
        <Pressable
          key={label}
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={() => router.push(href)}
          className="flex-1 items-center gap-2 rounded-card border border-line bg-surface px-1 py-3 active:opacity-80"
        >
          <View className="h-10 w-10 items-center justify-center rounded-full bg-mint">
            <Ionicons name={icon} size={20} color={colors.primary} />
          </View>
          <Text className="text-center text-xs font-medium text-ink">{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}
