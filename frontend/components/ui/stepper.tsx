import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'react-native';

import { colors } from '@/constants/theme';

type StepperProps = {
  label: string;
  onPrevious: () => void;
  /** Leave out at the newest period. */
  onNext?: () => void;
  onPressLabel?: () => void;
};

/** Moves back and forward one period at a time. */
export function Stepper({ label, onPrevious, onNext, onPressLabel }: StepperProps) {
  return (
    <View className="h-14 flex-row items-center rounded-field border border-line bg-surface">
      <Arrow label="Previous" icon="chevron-back" onPress={onPrevious} />
      <Pressable
        accessibilityRole={onPressLabel ? 'button' : 'text'}
        accessibilityLabel={onPressLabel ? `${label}, choose another` : label}
        disabled={!onPressLabel}
        onPress={onPressLabel}
        className="h-full flex-1 flex-row items-center justify-center gap-2"
      >
        <Text className="text-base font-semibold text-ink">{label}</Text>
        {onPressLabel && <Ionicons name="chevron-down" size={16} color={colors['ink-muted']} />}
      </Pressable>
      <Arrow label="Next" icon="chevron-forward" onPress={onNext} />
    </View>
  );
}

type ArrowProps = {
  label: string;
  icon: 'chevron-back' | 'chevron-forward';
  onPress?: () => void;
};

export function Arrow({ label, icon, onPress }: ArrowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      className={`h-14 w-14 items-center justify-center ${onPress ? '' : 'opacity-30'}`}
    >
      <Ionicons name={icon} size={20} color={colors.primary} />
    </Pressable>
  );
}
