import type { Category, EntryType } from '@/types/finance';

export type CategoryGroup = Category & { children: Category[] };

/** Top-level categories of one type with their subcategories, in the order the API sent them. */
export function groupCategories(categories: Category[], type: EntryType): CategoryGroup[] {
  return categories
    .filter((category) => category.type === type && !category.parent_id)
    .map((parent) => ({
      ...parent,
      children: categories.filter((category) => category.parent_id === parent.id),
    }));
}
