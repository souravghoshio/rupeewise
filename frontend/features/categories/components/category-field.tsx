import { Ionicons } from '@expo/vector-icons';
import { useController, type Control, type FieldValues, type Path } from 'react-hook-form';
import { Pressable, Text, View } from 'react-native';

import { FieldError } from '@/components/ui/chips';
import { colors } from '@/constants/theme';
import { iconOf } from '@/features/categories/icons';
import type { Category } from '@/types/finance';

type CategoryFieldProps<T extends FieldValues> = {
  control: Control<T, unknown, any>;
  name: Path<T>;
  categories: Category[];
  /** Runs after the choice has changed. */
  onChanged: () => void;
};

/** Every top-level category at once, each with its icon. */
export function CategoryField<T extends FieldValues>(props: CategoryFieldProps<T>) {
  const { control, name, categories, onChanged } = props;
  const { field, fieldState } = useController({ control, name });
  return (
    <View className="gap-2">
      <Text className="text-sm font-medium text-ink">Category</Text>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel="Category"
        className="flex-row flex-wrap rounded-card border border-line bg-surface p-2"
      >
        {categories.map((category) => {
          const selected = category.id === field.value;
          return (
            <Pressable
              key={category.id}
              accessibilityRole="radio"
              accessibilityLabel={category.name}
              accessibilityState={{ checked: selected }}
              onPress={() => {
                if (selected) return;
                field.onChange(category.id);
                onChanged();
              }}
              className="w-1/4 items-center gap-1 py-2 active:opacity-80"
            >
              <View
                className={`h-12 w-12 items-center justify-center rounded-full ${
                  selected ? 'bg-primary' : 'bg-mint'
                }`}
              >
                <Ionicons
                  name={iconOf(category)}
                  size={22}
                  color={selected ? colors.surface : colors.primary}
                />
              </View>
              <Text
                numberOfLines={2}
                className={`text-center text-xs text-ink ${selected ? 'font-semibold' : ''}`}
              >
                {category.name}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <FieldError message={fieldState.error?.message} />
    </View>
  );
}
