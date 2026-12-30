import { Ionicons } from '@expo/vector-icons';
import { useState, type ComponentProps } from 'react';
import { useController, type Control, type FieldValues, type Path } from 'react-hook-form';
import { Pressable, Text, View } from 'react-native';

import { Chips } from '@/components/ui/chips';
import { PickerBox } from '@/components/ui/picker-box';
import { Sheet } from '@/components/ui/sheet';
import { colors } from '@/constants/theme';
import type { IsoDate } from '@/types/finance';
import { addDays, formatDate, MONTHS, todayIso, toIsoDate } from '@/utils/dates';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

type DatePickerProps = {
  label: string;
  value: IsoDate | '';
  onChange: (value: IsoDate | '') => void;
  placeholder?: string;
  clearable?: boolean;
  error?: string;
};

/** Only offers today and earlier, because entries record money that has already moved. */
export function DatePicker(props: DatePickerProps) {
  const { label, value, onChange, placeholder = 'Choose', clearable, error } = props;
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <PickerBox
        label={label}
        text={value ? formatDate(value) : undefined}
        placeholder={placeholder}
        icon="calendar-outline"
        onPress={() => setIsOpen(true)}
        onClear={clearable ? () => onChange('') : undefined}
        error={error}
      />
      <Sheet title={label} visible={isOpen} onClose={() => setIsOpen(false)}>
        <Calendar
          selected={value}
          onSelect={(date) => {
            onChange(date);
            setIsOpen(false);
          }}
        />
      </Sheet>
    </>
  );
}

function Calendar(props: { selected: IsoDate | ''; onSelect: (date: IsoDate) => void }) {
  const today = todayIso();
  const [year, month] = (props.selected || today).split('-').map(Number);
  const [shown, setShown] = useState(() => new Date(year, month - 1, 1));

  const daysInMonth = new Date(shown.getFullYear(), shown.getMonth() + 1, 0).getDate();
  const cells: (IsoDate | null)[] = Array.from({ length: shown.getDay() }, () => null);
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(toIsoDate(new Date(shown.getFullYear(), shown.getMonth(), day)));
  }

  const monthsAhead = (months: number) =>
    new Date(shown.getFullYear(), shown.getMonth() + months, 1);
  const arrow = (label: string, icon: ComponentProps<typeof Ionicons>['name'], months: number) => {
    const target = monthsAhead(months);
    const disabled = toIsoDate(target) > today;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => setShown(target)}
        className={`h-11 w-11 items-center justify-center ${disabled ? 'opacity-30' : ''}`}
      >
        <Ionicons name={icon} size={20} color={colors.primary} />
      </Pressable>
    );
  };

  return (
    <View className="w-full max-w-sm gap-2 self-center">
      <View className="flex-row items-center">
        {arrow('Previous year', 'play-back-outline', -12)}
        {arrow('Previous month', 'chevron-back', -1)}
        <Text className="flex-1 text-center text-base font-semibold text-ink">
          {MONTHS[shown.getMonth()]} {shown.getFullYear()}
        </Text>
        {arrow('Next month', 'chevron-forward', 1)}
        {arrow('Next year', 'play-forward-outline', 12)}
      </View>
      <View className="flex-row flex-wrap">
        {WEEKDAYS.map((weekday) => (
          <Text key={weekday} className="w-[14.28%] py-2 text-center text-xs text-ink-muted">
            {weekday}
          </Text>
        ))}
        {cells.map((date, index) => {
          if (!date) return <View key={`blank-${index}`} className="h-11 w-[14.28%]" />;
          const selected = date === props.selected;
          const disabled = date > today;
          return (
            <Pressable
              key={date}
              accessibilityRole="button"
              accessibilityLabel={formatDate(date)}
              accessibilityState={{ selected, disabled }}
              disabled={disabled}
              onPress={() => props.onSelect(date)}
              className={`h-11 w-[14.28%] items-center justify-center rounded-field ${
                selected ? 'bg-primary' : date === today ? 'bg-mint' : ''
              } ${disabled ? 'opacity-30' : ''}`}
            >
              <Text className={`text-base ${selected ? 'text-surface' : 'text-ink'}`}>
                {Number(date.slice(-2))}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

type DateFieldProps<T extends FieldValues> = {
  control: Control<T, unknown, any>;
  name: Path<T>;
  label: string;
};

/** A date with shortcuts for the two days that most entries are about. */
export function DateField<T extends FieldValues>({ control, name, label }: DateFieldProps<T>) {
  const { field, fieldState } = useController({ control, name });
  const today = todayIso();
  return (
    <View className="gap-2">
      <DatePicker
        label={label}
        value={field.value}
        onChange={field.onChange}
        error={fieldState.error?.message}
      />
      <Chips
        label={`${label} shortcuts`}
        options={[
          { value: today, label: 'Today' },
          { value: addDays(today, -1), label: 'Yesterday' },
        ]}
        value={field.value}
        onChange={field.onChange}
      />
    </View>
  );
}
