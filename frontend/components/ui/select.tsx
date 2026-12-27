import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { useController, type Control, type FieldValues, type Path } from 'react-hook-form';
import { FlatList, Pressable, Text, View } from 'react-native';

import { PickerBox } from '@/components/ui/picker-box';
import { Sheet } from '@/components/ui/sheet';
import { colors } from '@/constants/theme';

export type SelectOption = {
  value: string;
  label: string;
  hint?: string;
  /** Drawn under the option above it, such as a subcategory. */
  indented?: boolean;
};

type SelectProps = {
  label: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** Adds a button that sets the value back to ''. */
  clearable?: boolean;
  error?: string;
};

export function Select(props: SelectProps) {
  const { label, options, value, onChange, placeholder = 'Choose', clearable, error } = props;
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <PickerBox
        label={label}
        text={options.find((option) => option.value === value)?.label}
        placeholder={placeholder}
        icon="chevron-down"
        onPress={() => setIsOpen(true)}
        onClear={clearable ? () => onChange('') : undefined}
        error={error}
      />
      <Sheet title={label} visible={isOpen} onClose={() => setIsOpen(false)}>
        <FlatList
          data={options}
          keyExtractor={(option) => option.value}
          className="shrink"
          ListEmptyComponent={<Text className="text-base text-ink-muted">Nothing here yet.</Text>}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={item.label}
              accessibilityState={{ selected: item.value === value }}
              onPress={() => {
                onChange(item.value);
                setIsOpen(false);
              }}
              className={`min-h-[52px] flex-row items-center gap-3 border-b border-line py-3 active:bg-background ${
                item.indented ? 'pl-6' : ''
              }`}
            >
              <View className="flex-1">
                <Text className="text-base text-ink">{item.label}</Text>
                {item.hint && <Text className="text-sm text-ink-muted">{item.hint}</Text>}
              </View>
              {item.value === value && (
                <Ionicons name="checkmark" size={20} color={colors.secondary} />
              )}
            </Pressable>
          )}
        />
      </Sheet>
    </>
  );
}

type SelectFieldProps<T extends FieldValues> = Omit<SelectProps, 'value' | 'onChange' | 'error'> & {
  control: Control<T, unknown, any>;
  name: Path<T>;
  /** Runs after the field has changed, for fields that depend on this one. */
  onChanged?: (value: string) => void;
};

export function SelectField<T extends FieldValues>(props: SelectFieldProps<T>) {
  const { control, name, onChanged, ...selectProps } = props;
  const { field, fieldState } = useController({ control, name });
  return (
    <Select
      {...selectProps}
      value={field.value}
      onChange={(value) => {
        field.onChange(value);
        onChanged?.(value);
      }}
      error={fieldState.error?.message}
    />
  );
}
