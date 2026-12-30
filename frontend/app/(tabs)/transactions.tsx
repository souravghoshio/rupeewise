import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, SectionList, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/ui/empty-state';
import { QueryStatus } from '@/components/ui/query-status';
import { ScreenTitle, TAB_BOTTOM_SPACE } from '@/components/ui/screen';
import { colors } from '@/constants/theme';
import { FilterPanel } from '@/features/transactions/components/filter-panel';
import { TransactionRow } from '@/features/transactions/components/transaction-row';
import { useTransactions } from '@/features/transactions/hooks';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import type { Transaction, TransactionFilters } from '@/types/finance';
import { formatDay } from '@/utils/dates';

type Section = { title: string; data: Transaction[] };

/** Days in the order of the list, or one untitled section when it is sorted by amount. */
function toSections(transactions: Transaction[], byDay: boolean): Section[] {
  const sections: Section[] = [];
  for (const transaction of transactions) {
    const title = byDay ? formatDay(transaction.occurred_on) : '';
    if (sections.at(-1)?.title !== title) sections.push({ title, data: [] });
    sections.at(-1)!.data.push(transaction);
  }
  return sections;
}

export default function TransactionsScreen() {
  const insets = useSafeAreaInsets();
  const [searchText, setSearchText] = useState('');
  const [filters, setFilters] = useState<TransactionFilters>({});
  const [showFilters, setShowFilters] = useState(false);
  const [isPulling, setIsPulling] = useState(false);
  const search = useDebouncedValue(searchText.trim());

  const list = useTransactions({ ...filters, search: search || undefined });
  const transactions = list.data?.pages.flatMap((page) => page.items) ?? [];
  const total = list.data?.pages[0].total ?? 0;
  const { sort, ...narrowing } = filters;
  const activeFilters = Object.values(narrowing).filter(Boolean).length;
  const byDay = !sort?.startsWith('amount');
  const isNarrowed = activeFilters > 0 || search !== '';

  const header = (
    <View className="gap-4 pb-4">
      <ScreenTitle>Transactions</ScreenTitle>
      <View className="flex-row gap-3">
        <View className="h-14 flex-1 flex-row items-center gap-2 rounded-field border border-line bg-surface px-4">
          <Ionicons name="search" size={20} color={colors['ink-muted']} />
          <TextInput
            accessibilityLabel="Search transactions"
            placeholder="Search"
            placeholderTextColor={colors['ink-muted']}
            value={searchText}
            onChangeText={setSearchText}
            maxLength={100}
            autoCorrect={false}
            returnKeyType="search"
            className="h-full min-w-0 flex-1 text-base text-ink web:outline-none"
          />
          {searchText !== '' && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              hitSlop={12}
              onPress={() => setSearchText('')}
            >
              <Ionicons name="close-circle" size={20} color={colors['ink-muted']} />
            </Pressable>
          )}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Filter and sort, ${activeFilters} active`}
          accessibilityState={{ expanded: showFilters }}
          onPress={() => setShowFilters(!showFilters)}
          className={`h-14 flex-row items-center gap-2 rounded-field border px-4 ${
            showFilters || activeFilters > 0 ? 'border-secondary bg-mint' : 'border-line bg-surface'
          }`}
        >
          <Ionicons name="options-outline" size={20} color={colors.primary} />
          {activeFilters > 0 && (
            <Text className="text-base font-semibold text-primary">{activeFilters}</Text>
          )}
        </Pressable>
      </View>
      {showFilters && <FilterPanel filters={filters} onChange={setFilters} />}
      {list.data && total > 0 && (
        <Text className="text-sm text-ink-muted">
          {total} {total === 1 ? 'transaction' : 'transactions'}
        </Text>
      )}
      {list.data && list.error && <QueryStatus error={list.error} onRetry={list.refetch} />}
    </View>
  );

  const empty = !list.data ? (
    <QueryStatus error={list.error} onRetry={list.refetch} />
  ) : isNarrowed ? (
    <EmptyState title="Nothing matches" message="Try a different search or fewer filters." />
  ) : (
    <EmptyState
      title="No transactions yet"
      message="Add your first income or expense to start your history."
      action={{ label: 'Add transaction', onPress: () => router.push('/transactions/new') }}
    />
  );

  return (
    <SectionList
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{
        paddingTop: insets.top + 20,
        paddingBottom: TAB_BOTTOM_SPACE,
        paddingHorizontal: 20,
        width: '100%',
        maxWidth: 672,
        alignSelf: 'center',
      }}
      keyboardShouldPersistTaps="handled"
      stickySectionHeadersEnabled={false}
      sections={toSections(transactions, byDay)}
      keyExtractor={(transaction) => transaction.id}
      renderSectionHeader={({ section }) =>
        section.title ? (
          <Text accessibilityRole="header" className="px-1 pb-2 text-sm font-semibold text-ink-muted">
            {section.title}
          </Text>
        ) : null
      }
      renderItem={({ item, index, section }) => {
        const isFirst = index === 0;
        const isLast = index === section.data.length - 1;
        return (
          <View
            className={`overflow-hidden border-x border-t border-line bg-surface ${
              isFirst ? 'rounded-t-card' : ''
            } ${isLast ? 'mb-5 rounded-b-card border-b' : ''}`}
          >
            <TransactionRow transaction={item} showDate={!byDay} />
          </View>
        );
      }}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      ListFooterComponent={
        list.isFetchingNextPage ? <ActivityIndicator color={colors.primary} /> : undefined
      }
      onEndReachedThreshold={0.5}
      onEndReached={() => {
        if (list.hasNextPage && !list.isFetching) void list.fetchNextPage();
      }}
      refreshing={isPulling}
      onRefresh={() => {
        setIsPulling(true);
        void list.refetch().finally(() => setIsPulling(false));
      }}
    />
  );
}
