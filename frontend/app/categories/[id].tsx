import { useLocalSearchParams } from 'expo-router';

import { ConfirmButton } from '@/components/ui/confirm-button';
import { EmptyState } from '@/components/ui/empty-state';
import { QueryStatus } from '@/components/ui/query-status';
import { StackPage } from '@/components/ui/stack-page';
import { CategoryForm } from '@/features/categories/components/category-form';
import { useCategories, useDeleteCategory, useRenameCategory } from '@/features/categories/hooks';
import { goBack } from '@/utils/navigation';

export default function EditCategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: categories, error, refetch } = useCategories();
  const category = categories?.find((item) => item.id === id);
  const rename = useRenameCategory(id);
  const remove = useDeleteCategory(id);
  const leave = { onSuccess: () => goBack('/categories') };

  return (
    <StackPage title="Edit category">
      {!categories && <QueryStatus error={error} onRetry={refetch} />}
      {categories && !category && (
        <EmptyState title="Not found" message="This category no longer exists." />
      )}
      {category && (
        <>
          <CategoryForm
            name={category.name}
            submitLabel="Save name"
            loading={rename.isPending}
            error={rename.error}
            onSubmit={(name) => rename.mutate(name, leave)}
          />
          <ConfirmButton
            label="Delete category"
            question="Only a category without transactions or subcategories can be deleted."
            loading={remove.isPending}
            error={remove.error}
            onConfirm={() => remove.mutate(undefined, leave)}
          />
        </>
      )}
    </StackPage>
  );
}
