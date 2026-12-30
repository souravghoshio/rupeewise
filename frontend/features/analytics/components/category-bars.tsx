import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';

import { colors } from '@/constants/theme';
import { categoryIcon } from '@/features/categories/icons';
import type { CategoryAmount } from '@/types/analytics';
import { formatMoney } from '@/utils/money';

type CategoryBarsProps = {
  items: CategoryAmount[];
  /** Adds the previous period's bar and the change since then. */
  compare?: boolean;
};

/** Bars from a shared start, longest first, each with its exact amount. */
export function CategoryBars({ items, compare = false }: CategoryBarsProps) {
  const longest = Math.max(
    ...items.map((item) => Number(item.amount)),
    ...(compare ? items.map((item) => Number(item.previous_amount)) : []),
  );
  const width = (amount: string) => `${(Number(amount) / longest) * 100}%` as const;

  return (
    <View className="gap-4">
      {items.map((item) => (
        <View key={item.category_id} accessible className="gap-1">
          <View className="flex-row items-center gap-2">
            <Ionicons name={categoryIcon(item.category_id)} size={18} color={colors.primary} />
            <Text numberOfLines={1} className="flex-1 text-base text-ink">
              {item.category_name}
            </Text>
            <Text className="text-base font-semibold text-ink">{formatMoney(item.amount)}</Text>
          </View>
          <View className="h-3 rounded-r bg-secondary" style={{ width: width(item.amount) }} />
          {compare && (
            <View
              className="h-2 rounded-r bg-ink-muted opacity-50"
              style={{ width: width(item.previous_amount) }}
            />
          )}
          <Text className="text-sm text-ink-muted">
            {compare ? changeText(item) : `${item.share}% of spending`}
          </Text>
        </View>
      ))}
    </View>
  );
}

function changeText({ change, previous_amount }: CategoryAmount): string {
  if (Number(change) === 0) return 'Same as before';
  if (Number(previous_amount) === 0) return 'Nothing spent before';
  const direction = change.startsWith('-') ? 'less' : 'more';
  return `${formatMoney(change.replace('-', ''))} ${direction} than ${formatMoney(previous_amount)}`;
}
