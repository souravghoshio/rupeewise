import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, Text } from 'react-native';

import { colors } from '@/constants/theme';

/** Floats over every tab. */
export function AddTransactionButton() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Add transaction"
      onPress={() => router.push('/transactions/new')}
      className="absolute bottom-5 right-5 h-14 flex-row items-center gap-2 rounded-full bg-primary px-6 active:opacity-80"
    >
      <Ionicons name="add" size={24} color={colors.surface} />
      <Text className="text-base font-semibold text-surface">Add</Text>
    </Pressable>
  );
}
