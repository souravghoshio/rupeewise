import { ActivityIndicator, Pressable, Text } from 'react-native';

import { colors } from '@/constants/theme';

const VARIANTS = {
  primary: { box: 'bg-primary', text: 'text-surface', spinner: colors.surface },
  secondary: {
    box: 'border border-line bg-surface',
    text: 'text-primary',
    spinner: colors.primary,
  },
  danger: { box: 'border border-danger bg-surface', text: 'text-danger', spinner: colors.danger },
};

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: keyof typeof VARIANTS;
  loading?: boolean;
};

export function Button({ label, onPress, variant = 'primary', loading = false }: ButtonProps) {
  const style = VARIANTS[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: loading, busy: loading }}
      disabled={loading}
      onPress={onPress}
      className={`h-14 items-center justify-center rounded-field px-5 active:opacity-80 ${style.box}`}
    >
      {loading ? (
        <ActivityIndicator color={style.spinner} />
      ) : (
        <Text className={`text-base font-semibold ${style.text}`}>{label}</Text>
      )}
    </Pressable>
  );
}
