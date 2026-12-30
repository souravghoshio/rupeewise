import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { QueryStatus } from '@/components/ui/query-status';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { StackPage } from '@/components/ui/stack-page';
import { colors } from '@/constants/theme';
import { useCategories } from '@/features/categories/hooks';
import { iconOf } from '@/features/categories/icons';
import { groupCategories } from '@/features/categories/tree';
import type { Category, EntryType } from '@/types/finance';

const TYPES = [
  { value: 'EXPENSE' as const, label: 'Expense' },
  { value: 'INCOME' as const, label: 'Income' },
];

const addCategory = (type: EntryType, parentId?: string) =>
  router.push({ pathname: '/categories/new', params: { type, parent_id: parentId } });

export default function CategoriesScreen() {
  const [type, setType] = useState<EntryType>('EXPENSE');
  const { data: categories, error, refetch } = useCategories();
  return (
    <StackPage title="Categories">
      <SegmentedControl label="Type" options={TYPES} value={type} onChange={setType} />
      {!categories && <QueryStatus error={error} onRetry={refetch} />}
      {categories && <Button label="Add category" onPress={() => addCategory(type)} />}
      {groupCategories(categories ?? [], type).map((group) => (
        <Card key={group.id}>
          <CategoryLink category={group} isParent />
          {group.children.map((child) => (
            <CategoryLink key={child.id} category={child} />
          ))}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Add subcategory to ${group.name}`}
            onPress={() => addCategory(type, group.id)}
            className="h-11 justify-center"
          >
            <Text className="text-base font-semibold text-secondary">Add subcategory</Text>
          </Pressable>
        </Card>
      ))}
    </StackPage>
  );
}

function CategoryLink({ category, isParent }: { category: Category; isParent?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Edit ${category.name}`}
      onPress={() => router.push(`/categories/${category.id}`)}
      className="h-11 flex-row items-center gap-3"
    >
      {isParent && <Ionicons name={iconOf(category)} size={22} color={colors.primary} />}
      <View className="flex-1">
        <Text className={isParent ? 'text-lg font-semibold text-ink' : 'text-base text-ink'}>
          {category.name}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors['ink-muted']} />
    </Pressable>
  );
}
