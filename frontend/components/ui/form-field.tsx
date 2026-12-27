import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { useController, type Control, type FieldValues, type Path } from 'react-hook-form';
import { Pressable, Text, TextInput, View, type TextInputProps } from 'react-native';

import { colors } from '@/constants/theme';

type FormFieldProps<T extends FieldValues> = Omit<
  TextInputProps,
  'value' | 'onChangeText' | 'onBlur' | 'secureTextEntry'
> & {
  control: Control<T, unknown, any>;
  name: Path<T>;
  label: string;
  /** Hides the text and adds a button to show it. */
  password?: boolean;
};

export function FormField<T extends FieldValues>({
  control,
  name,
  label,
  password = false,
  ...inputProps
}: FormFieldProps<T>) {
  const { field, fieldState } = useController({ control, name });
  const [isFocused, setIsFocused] = useState(false);
  const [isHidden, setIsHidden] = useState(password);
  const error = fieldState.error?.message;
  const border = error ? 'border-danger' : isFocused ? 'border-secondary' : 'border-line';

  return (
    <View className="gap-2">
      <Text className="text-sm font-medium text-ink">{label}</Text>
      <View className={`h-14 flex-row items-center rounded-field border bg-surface ${border}`}>
        <TextInput
          {...inputProps}
          ref={field.ref}
          accessibilityLabel={label}
          value={field.value}
          onChangeText={field.onChange}
          onFocus={() => setIsFocused(true)}
          onBlur={() => {
            setIsFocused(false);
            field.onBlur();
          }}
          secureTextEntry={isHidden}
          placeholderTextColor={colors['ink-muted']}
          className="h-full flex-1 px-4 text-base text-ink web:outline-none"
        />
        {password && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isHidden ? 'Show password' : 'Hide password'}
            onPress={() => setIsHidden(!isHidden)}
            className="h-full w-14 items-center justify-center"
          >
            <Ionicons
              name={isHidden ? 'eye-outline' : 'eye-off-outline'}
              size={20}
              color={colors['ink-muted']}
            />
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
