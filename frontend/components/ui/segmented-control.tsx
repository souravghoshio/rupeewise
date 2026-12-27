import { Pressable, Text, View } from 'react-native';

type SegmentedControlProps<T extends string> = {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

export function SegmentedControl<T extends string>(props: SegmentedControlProps<T>) {
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={props.label}
      className="flex-row rounded-field bg-mint p-1"
    >
      {props.options.map(({ value, label }) => {
        const selected = value === props.value;
        return (
          <Pressable
            key={value}
            accessibilityRole="radio"
            accessibilityLabel={label}
            accessibilityState={{ checked: selected }}
            onPress={() => props.onChange(value)}
            className={`h-11 flex-1 items-center justify-center rounded-field ${
              selected ? 'bg-primary' : ''
            }`}
          >
            <Text className={`font-semibold ${selected ? 'text-surface' : 'text-primary'}`}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
