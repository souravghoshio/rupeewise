import { useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';

import { StackPage } from '@/components/ui/stack-page';
import { CategoryForm } from '@/features/categories/components/category-form';
import { useCategories, useCreateCategory } from '@/features/categories/hooks';
import { goBack } from '@/utils/navigation';

export default function NewCategoryScreen() {
  const params = useLocalSearchParams<{ type?: string; parent_id?: string }>();
  const type = params.type === 'INCOME' ? 'INCOME' : 'EXPENSE';
  const { data: categories } = useCategories();
  const parent = categories?.find((category) => category.id === params.parent_id);
  const create = useCreateCategory();
  return (
    <StackPage title={params.parent_id ? 'Add subcategory' : 'Add category'}>
      <Text className="text-base text-ink-muted">
        {parent ? `Under ${parent.name}` : type === 'INCOME' ? 'For income' : 'For expenses'}
      </Text>
      <CategoryForm
        submitLabel="Add"
        loading={create.isPending}
        error={create.error}
        onSubmit={(name) =>
          create.mutate(
            { name, type, parent_id: params.parent_id ?? null },
            { onSuccess: () => goBack('/categories') },
          )
        }
      />
    </StackPage>
  );
}
