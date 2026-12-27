import { Text } from 'react-native';

import { SectionCard } from '@/components/ui/section-card';
import { CategoryBars } from '@/features/analytics/components/category-bars';
import { useCategoryBreakdown } from '@/features/analytics/hooks';
import type { DateRange } from '@/types/finance';
import { formatRange } from '@/utils/dates';

type TopCategoriesCardProps = { title: string; range: DateRange };

/** The five categories with the most spending. */
export function TopCategoriesCard({ title, range }: TopCategoriesCardProps) {
  const query = useCategoryBreakdown(range);
  return (
    <SectionCard title={title} subtitle={formatRange(range)} query={query}>
      {({ items }) => {
        const spent = items.filter((item) => Number(item.amount) > 0);
        if (spent.length === 0) {
          return <Text className="text-base text-ink-muted">No expenses in this time.</Text>;
        }
        return (
          <>
            <CategoryBars items={spent.slice(0, 5)} />
            {spent.length > 5 && (
              <Text className="text-sm text-ink-muted">
                Top 5 of {spent.length} categories with spending
              </Text>
            )}
          </>
        );
      }}
    </SectionCard>
  );
}
