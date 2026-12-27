import { useMutation, useQuery } from '@tanstack/react-query';

import { categoryService, type CategoryInput } from '@/services/category-service';
import { refreshFinanceData } from '@/services/query-client';

export function useCategories() {
  return useQuery({ queryKey: ['categories'], queryFn: categoryService.list });
}

export function useCreateCategory() {
  return useMutation({
    mutationFn: (input: CategoryInput) => categoryService.create(input),
    onSuccess: refreshFinanceData,
  });
}

export function useRenameCategory(id: string) {
  return useMutation({
    mutationFn: (name: string) => categoryService.rename(id, name),
    onSuccess: refreshFinanceData,
  });
}

export function useDeleteCategory(id: string) {
  return useMutation({
    mutationFn: () => categoryService.remove(id),
    onSuccess: refreshFinanceData,
  });
}
