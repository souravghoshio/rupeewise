import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Sheet } from '@/components/ui/sheet';
import { Arrow, Stepper } from '@/components/ui/stepper';
import type { IsoDate } from '@/types/finance';
import { addMonths, formatMonth, MONTHS, startOfMonth, todayIso } from '@/utils/dates';

type MonthPickerProps = {
  /** The first day of the chosen month. */
  value: IsoDate;
  onChange: (month: IsoDate) => void;
};

/** Steps through months, or jumps to any past month from a sheet. */
export function MonthPicker({ value, onChange }: MonthPickerProps) {
  const [shownYear, setShownYear] = useState<number | null>(null);
  const current = startOfMonth(todayIso());
  const currentYear = Number(current.slice(0, 4));
  const next = addMonths(value, 1);
  const close = () => setShownYear(null);
  const year = shownYear ?? Number(value.slice(0, 4));

  return (
    <>
      <Stepper
        label={formatMonth(value)}
        onPrevious={() => onChange(addMonths(value, -1))}
        onNext={next <= current ? () => onChange(next) : undefined}
        onPressLabel={() => setShownYear(year)}
      />
      <Sheet title="Choose a month" visible={shownYear !== null} onClose={close}>
        <View className="flex-row items-center">
          <Arrow
            label="Previous year"
            icon="chevron-back"
            onPress={() => setShownYear(year - 1)}
          />
          <Text className="flex-1 text-center text-base font-semibold text-ink">{year}</Text>
          <Arrow
            label="Next year"
            icon="chevron-forward"
            onPress={year < currentYear ? () => setShownYear(year + 1) : undefined}
          />
        </View>
        <View className="flex-row flex-wrap">
          {MONTHS.map((name, index) => {
            const month = `${year}-${String(index + 1).padStart(2, '0')}-01`;
            const selected = month === value;
            const disabled = month > current;
            return (
              <Pressable
                key={name}
                accessibilityRole="button"
                accessibilityLabel={`${name} ${year}`}
                accessibilityState={{ selected, disabled }}
                disabled={disabled}
                onPress={() => {
                  onChange(month);
                  close();
                }}
                className={`h-12 w-1/4 items-center justify-center rounded-field ${
                  selected ? 'bg-primary' : ''
                } ${disabled ? 'opacity-30' : ''}`}
              >
                <Text className={`text-base ${selected ? 'text-surface' : 'text-ink'}`}>
                  {name.slice(0, 3)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Sheet>
    </>
  );
}
