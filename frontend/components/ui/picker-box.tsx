import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, Text, View } from 'react-native';

import { colors } from '@/constants/theme';

type PickerBoxProps = {
  label: string;
  /** The chosen value as text, or undefined to show the placeholder. */
  text: string | undefined;
  placeholder: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  onPress: () => void;
  onClear?: () => void;
  error?: string;
};

/** Looks like a text field, but opens a sheet to choose from. */
export function PickerBox(props: PickerBoxProps) {
  const { label, text, placeholder, icon, onPress, onClear, error } = props;
  return (
    <View className="gap-2">
      <Text className="text-sm font-medium text-ink">{label}</Text>
      <View
        className={`h-14 flex-row items-center rounded-field border bg-surface ${
          error ? 'border-danger' : 'border-line'
        }`}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${text ?? placeholder}`}
          onPress={onPress}
          className="h-full flex-1 flex-row items-center gap-2 px-4"
        >
          <Text
            numberOfLines={1}
            className={`flex-1 text-base ${text ? 'text-ink' : 'text-ink-muted'}`}
          >
            {text ?? placeholder}
          </Text>
          {!(onClear && text) && <Ionicons name={icon} size={20} color={colors['ink-muted']} />}
        </Pressable>
        {onClear && text && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Clear ${label.toLowerCase()}`}
            onPress={onClear}
            className="h-full w-14 items-center justify-center"
          >
            <Ionicons name="close-circle" size={20} color={colors['ink-muted']} />
          </Pressable>
        )}
      </View>
      {error && (
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {error}
        </Text>
      )}
    </View>
  );
}
