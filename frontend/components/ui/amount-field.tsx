import { useController, type Control, type FieldValues, type Path } from 'react-hook-form';
import { Text, TextInput, useWindowDimensions, View } from 'react-native';

import { FieldError } from '@/components/ui/chips';
import { colors } from '@/constants/theme';

type AmountFieldProps<T extends FieldValues> = {
  control: Control<T, unknown, any>;
  name: Path<T>;
  autoFocus?: boolean;
};

/** The amount in large figures, because it is what an entry is about. */
export function AmountField<T extends FieldValues>(props: AmountFieldProps<T>) {
  const { control, name, autoFocus } = props;
  const { field, fieldState } = useController({ control, name });
  const { fontScale } = useWindowDimensions();
  return (
    <View
      className={`items-center gap-1 rounded-card border bg-surface px-5 py-4 ${
        fieldState.error ? 'border-danger' : 'border-line'
      }`}
    >
      <Text className="text-sm text-ink-muted">Amount</Text>
      <View className="w-full flex-row items-center justify-center gap-1">
        <Text className="text-4xl font-semibold text-ink-muted">₹</Text>
        <TextInput
          ref={field.ref}
          accessibilityLabel="Amount in rupees"
          autoFocus={autoFocus}
          value={field.value}
          onChangeText={field.onChange}
          onBlur={field.onBlur}
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor={colors['ink-muted']}
          maxLength={18}
          // Grows with the text, which keeps the sign next to the first figure.
          style={{ width: Math.max(1, field.value.length) * 23 * fontScale + 16 }}
          textAlignVertical="center"
          // No padding above and below: Android adds its own, which cuts off figures this large.
          className="min-h-14 max-w-[85%] py-0 text-4xl font-bold text-ink web:outline-none"
        />
      </View>
      <FieldError message={fieldState.error?.message} />
    </View>
  );
}
