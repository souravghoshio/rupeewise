import { apiRequest } from '@/services/api-client';
import type { Category, EntryType } from '@/types/finance';

export type CategoryInput = { name: string; type: EntryType; parent_id: string | null };

export const categoryService = {
  list: () => apiRequest<Category[]>('/categories'),
  create: (input: CategoryInput) =>
    apiRequest<Category>('/categories', { method: 'POST', body: input }),
  rename: (id: string, name: string) =>
    apiRequest<Category>(`/categories/${id}`, { method: 'PATCH', body: { name } }),
  remove: (id: string) => apiRequest<void>(`/categories/${id}`, { method: 'DELETE' }),
};
