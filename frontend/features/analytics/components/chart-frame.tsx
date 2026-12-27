import { useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { colors } from '@/constants/theme';
import { niceScale, periodName, periodTick, type Scale } from '@/features/analytics/chart-data';
import type { GroupBy, Period } from '@/types/analytics';
import type { Money } from '@/types/finance';
import { formatMoney, formatShortMoney } from '@/utils/money';

const PLOT_HEIGHT = 160;
const AXIS_WIDTH = 48;
const MIN_TICK_WIDTH = 40;

export type ChartSeries<T> = { label: string; color: string; amount: (period: T) => Money };

type ChartFrameProps<T extends Period> = {
  periods: T[];
  groupBy: GroupBy;
  series: ChartSeries<T>[];
  emptyMessage: string;
  /** Draws the marks. `slot` is the width that belongs to one period. */
  children: (layout: { slot: number; settings: ReturnType<typeof axisSettings> }) => ReactNode;
};

/**
 * What every chart over time shares: the exact amounts of the chosen period, which double as
 * the legend, and a full-height tap area for each period, however small its bar is.
 */
export function ChartFrame<T extends Period>(props: ChartFrameProps<T>) {
  const { periods, groupBy, series, emptyMessage, children } = props;
  const [width, setWidth] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);

  const values = periods.flatMap((period) => series.map((one) => Number(one.amount(period))));
  if (values.every((value) => value === 0)) {
    return <Text className="text-base leading-6 text-ink-muted">{emptyMessage}</Text>;
  }

  const selected = periods.find((period) => period.period_start === chosen) ?? periods.at(-1)!;
  const slot = (width - AXIS_WIDTH) / periods.length;
  const tickEvery = Math.ceil(MIN_TICK_WIDTH / Math.max(slot, 1));

  return (
    <>
      <View accessibilityLiveRegion="polite" className="gap-1">
        <Text className="text-sm font-medium text-ink">{periodName(selected, groupBy)}</Text>
        {series.map((one) => (
          <View key={one.label} className="flex-row items-center gap-2">
            <View className="h-3 w-3 rounded-full" style={{ backgroundColor: one.color }} />
            <Text className="flex-1 text-sm text-ink-muted">{one.label}</Text>
            <Text className="text-base font-semibold text-ink">
              {formatMoney(one.amount(selected))}
            </Text>
          </View>
        ))}
      </View>
      <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {width > 0 && (
          <>
            <View pointerEvents="none" className="overflow-hidden">
              {children({ slot, settings: axisSettings(niceScale(values), width - AXIS_WIDTH) })}
            </View>
            <View className="h-6" />
            <View className="absolute inset-y-0 right-0 flex-row" style={{ left: AXIS_WIDTH }}>
              {periods.map((period, index) => {
                const isSelected = period === selected;
                // Counted from the end, so the newest period always has its name.
                const hasTick = (periods.length - 1 - index) % tickEvery === 0;
                const amounts = series.map(
                  (one) => `${one.label} ${formatMoney(one.amount(period))}`,
                );
                return (
                  <Pressable
                    key={period.period_start}
                    accessibilityRole="button"
                    accessibilityLabel={`${periodName(period, groupBy)}: ${amounts.join(', ')}`}
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => setChosen(period.period_start)}
                    className="flex-1 items-center justify-end"
                  >
                    {isSelected && (
                      <View className="absolute inset-0 rounded-lg bg-secondary opacity-10" />
                    )}
                    {hasTick && (
                      // The View keeps the name whole where it is wider than its column.
                      <View style={{ width: MIN_TICK_WIDTH }}>
                        <Text
                          numberOfLines={1}
                          className={`h-6 text-center text-xs leading-6 ${
                            isSelected ? 'font-semibold text-ink' : 'text-ink-muted'
                          }`}
                        >
                          {periodTick(period, groupBy, periods.length > 12)}
                        </Text>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
      </View>
    </>
  );
}

/** The chart library's settings for a plain, light axis. */
function axisSettings({ step, above, below }: Scale, plotWidth: number) {
  const stepHeight = PLOT_HEIGHT / (above + below);
  return {
    width: plotWidth,
    height: stepHeight * above,
    stepHeight,
    stepValue: step,
    maxValue: step * above,
    noOfSections: above,
    noOfSectionsBelowXAxis: below,
    mostNegativeValue: -step * below,
    formatYLabel: (label: string) => formatShortMoney(Number(label)),
    yAxisLabelWidth: AXIS_WIDTH,
    yAxisThickness: 0,
    yAxisTextStyle: { color: colors['ink-muted'], fontSize: 11 },
    xAxisColor: colors.line,
    xAxisThickness: 1,
    xAxisLabelsHeight: 0,
    rulesType: 'solid' as const,
    rulesColor: colors.line,
    rulesThickness: 1,
    disableScroll: true,
    endSpacing: 0,
  };
}
