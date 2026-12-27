import { ActivityIndicator, Pressable, Text } from 'react-native';

import { colors } from '@/constants/theme';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  loading?: boolean;
};

export function Button({ label, onPress, variant = 'primary', loading = false }: ButtonProps) {
  const isPrimary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: loading, busy: loading }}
      disabled={loading}
      onPress={onPress}
      className={`h-14 items-center justify-center rounded-field px-5 active:opacity-80 ${
        isPrimary ? 'bg-primary' : 'border border-line bg-surface'
      }`}
    >
      {loading ? (
        <ActivityIndicator color={isPrimary ? colors.surface : colors.primary} />
      ) : (
        <Text className={`text-base font-semibold ${isPrimary ? 'text-surface' : 'text-primary'}`}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}
