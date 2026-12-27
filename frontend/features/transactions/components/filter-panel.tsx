import { Pressable, Text } from 'react-native';

import { Card } from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-picker';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Select, type SelectOption } from '@/components/ui/select';
import { useAccounts } from '@/features/accounts/hooks';
import { useCategories } from '@/features/categories/hooks';
import { groupCategories } from '@/features/categories/tree';
import type { TransactionFilters, TransactionSort } from '@/services/transaction-service';
import type { EntryType } from '@/types/finance';

const TYPES: { value: EntryType | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'INCOME', label: 'Income' },
  { value: 'EXPENSE', label: 'Expense' },
];

const SORTS: { value: TransactionSort; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'amount_high', label: 'Highest amount' },
  { value: 'amount_low', label: 'Lowest amount' },
];

type FilterPanelProps = {
  filters: TransactionFilters;
  onChange: (filters: TransactionFilters) => void;
};

export function FilterPanel({ filters, onChange }: FilterPanelProps) {
  const accounts = useAccounts();
  const categories = useCategories();
  const set = (changes: TransactionFilters) => onChange({ ...filters, ...changes });

  const types: EntryType[] = filters.type ? [filters.type] : ['EXPENSE', 'INCOME'];
  const categoryOptions: SelectOption[] = types
    .flatMap((type) => groupCategories(categories.data ?? [], type))
    .flatMap((group) => [
      { value: group.id, label: group.name },
      ...group.children.map((child) => ({ value: child.id, label: child.name, indented: true })),
    ]);
  // Archived accounts still have history to look through.
  const accountChoices = (accounts.data ?? []).map((account) => ({
    value: account.id,
    label: account.is_active ? account.name : `${account.name} (archived)`,
  }));

  return (
    <Card>
      <SegmentedControl
        label="Type"
        options={TYPES}
        value={filters.type ?? 'ALL'}
        onChange={(type) =>
          set({ type: type === 'ALL' ? undefined : type, category_id: undefined })
        }
      />
      <Select
        label="Account"
        placeholder="All accounts"
        clearable
        options={accountChoices}
        value={filters.account_id ?? ''}
        onChange={(value) => set({ account_id: value || undefined })}
      />
      <Select
        label="Category"
        placeholder="All categories"
        clearable
        options={categoryOptions}
        value={filters.category_id ?? ''}
        onChange={(value) => set({ category_id: value || undefined })}
      />
      <DatePicker
        label="From"
        placeholder="Any date"
        clearable
        value={filters.date_from ?? ''}
        onChange={(date) => {
          // Moving one end past the other drags it along, so the range is always valid.
          const outOfOrder = date && filters.date_to && date > filters.date_to;
          set({ date_from: date || undefined, ...(outOfOrder && { date_to: date }) });
        }}
      />
      <DatePicker
        label="To"
        placeholder="Any date"
        clearable
        value={filters.date_to ?? ''}
        onChange={(date) => {
          const outOfOrder = date && filters.date_from && date < filters.date_from;
          set({ date_to: date || undefined, ...(outOfOrder && { date_from: date }) });
        }}
      />
      <Select
        label="Sort by"
        options={SORTS}
        value={filters.sort ?? 'newest'}
        onChange={(value) => set({ sort: value as TransactionSort })}
      />
      <Pressable
        accessibilityRole="button"
        onPress={() => onChange({})}
        className="h-11 items-center justify-center"
      >
        <Text className="text-base font-semibold text-secondary">Clear filters</Text>
      </Pressable>
    </Card>
  );
}
