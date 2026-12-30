import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { View } from 'react-native';

import { colors } from '@/constants/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

type IconCircleProps = { name: IconName; tone?: 'mint' | 'plain' | 'solid' };

const TONES = {
  mint: { box: 'bg-mint', color: colors.primary },
  plain: { box: 'bg-background', color: colors.primary },
  solid: { box: 'bg-primary', color: colors.surface },
};

export function IconCircle({ name, tone = 'mint' }: IconCircleProps) {
  const { box, color } = TONES[tone];
  return (
    <View className={`h-11 w-11 items-center justify-center rounded-full ${box}`}>
      <Ionicons name={name} size={20} color={color} />
    </View>
  );
}
