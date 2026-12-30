import { Ionicons } from '@expo/vector-icons';
import { Children, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { IconCircle, type IconName } from '@/components/ui/icon-circle';
import { colors } from '@/constants/theme';

/** Rows that belong together, in one card with thin lines between them. */
export function ListGroup({ title, children }: { title?: string; children: ReactNode }) {
  const rows = Children.toArray(children);
  return (
    <View className="gap-2">
      {title && (
        <Text accessibilityRole="header" className="px-1 text-sm font-semibold text-ink-muted">
          {title}
        </Text>
      )}
      <View className="overflow-hidden rounded-card border border-line bg-surface">
        {rows.map((row, index) => (
          <View key={index} className={index > 0 ? 'border-t border-line' : ''}>
            {row}
          </View>
        ))}
      </View>
    </View>
  );
}

type ListRowProps = {
  icon: IconName;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  /** Replaces the arrow at the end, for example with a switch. */
  trailing?: ReactNode;
};

export function ListRow({ icon, title, subtitle, onPress, trailing }: ListRowProps) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={onPress && (subtitle ? `${title}, ${subtitle}` : title)}
      disabled={!onPress}
      onPress={onPress}
      className="min-h-[68px] flex-row items-center gap-3 px-4 py-3 active:bg-background"
    >
      <IconCircle name={icon} />
      <View className="flex-1">
        <Text className="text-base font-medium text-ink">{title}</Text>
        {subtitle && <Text className="text-sm text-ink-muted">{subtitle}</Text>}
      </View>
      {trailing ??
        (onPress && <Ionicons name="chevron-forward" size={18} color={colors['ink-muted']} />)}
    </Pressable>
  );
}
