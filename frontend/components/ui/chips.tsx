import { useController, type Control, type FieldValues, type Path } from 'react-hook-form';
import { Pressable, Text, View } from 'react-native';

export type Chip = { value: string; label: string };

type ChipsProps = {
  label: string;
  options: Chip[];
  value: string;
  onChange: (value: string) => void;
};

/** A few choices side by side, so choosing takes one tap. */
export function Chips({ label, options, value, onChange }: ChipsProps) {
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      className="flex-row flex-wrap gap-2"
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(option.value)}
            className={`h-11 max-w-full justify-center rounded-full border px-4 active:opacity-80 ${
              selected ? 'border-primary bg-primary' : 'border-line bg-surface'
            }`}
          >
            <Text
              numberOfLines={1}
              className={`text-sm font-medium ${selected ? 'text-surface' : 'text-ink'}`}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

type ChipFieldProps<T extends FieldValues> = {
  control: Control<T, unknown, any>;
  name: Path<T>;
  label: string;
  options: Chip[];
  /** Tapping the chosen chip again sets the value back to ''. */
  clearable?: boolean;
};

export function ChipField<T extends FieldValues>(props: ChipFieldProps<T>) {
  const { control, name, label, options, clearable } = props;
  const { field, fieldState } = useController({ control, name });
  return (
    <View className="gap-2">
      <Text className="text-sm font-medium text-ink">{label}</Text>
      <Chips
        label={label}
        options={options}
        value={field.value}
        onChange={(value) => field.onChange(clearable && value === field.value ? '' : value)}
      />
      <FieldError message={fieldState.error?.message} />
    </View>
  );
}

export function FieldError({ message }: { message: string | undefined }) {
  if (!message) return null;
  return (
    <Text accessibilityRole="alert" className="text-sm text-danger">
      {message}
    </Text>
  );
}
