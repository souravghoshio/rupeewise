import { Text, View } from 'react-native';

import { SectionCard } from '@/components/ui/section-card';
import { CategoryBars } from '@/features/analytics/components/category-bars';
import { useCategoryBreakdown } from '@/features/analytics/hooks';
import type { DateRange } from '@/types/finance';
import { formatRange } from '@/utils/dates';
import { formatMoney } from '@/utils/money';

/** Every category against the period before. */
export function CategoryComparisonCard({ range }: { range: DateRange }) {
  const query = useCategoryBreakdown(range);
  return (
    <SectionCard title="Category comparison" query={query}>
      {({ items, total, previous_total, previous_from, previous_to }) => (
        <>
          <Key
            swatch="bg-secondary"
            label={formatRange(range)}
            amount={formatMoney(total)}
          />
          <Key
            swatch="bg-ink-muted opacity-50"
            label={formatRange({ date_from: previous_from, date_to: previous_to })}
            amount={formatMoney(previous_total)}
          />
          {items.length === 0 ? (
            <Text className="text-base text-ink-muted">No expenses in either period.</Text>
          ) : (
            <CategoryBars items={items} compare />
          )}
        </>
      )}
    </SectionCard>
  );
}

function Key({ swatch, label, amount }: { swatch: string; label: string; amount: string }) {
  return (
    <View accessible className="flex-row items-center gap-2">
      <View className={`h-3 w-3 rounded-full ${swatch}`} />
      <Text className="flex-1 text-sm text-ink-muted">{label}</Text>
      <Text className="text-sm font-semibold text-ink">{amount}</Text>
    </View>
  );
}
