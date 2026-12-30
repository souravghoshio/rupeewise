import type { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

import type { Category } from '@/types/finance';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** By the ids in database/default-categories.ts, so a renamed category keeps its icon. */
const ICONS: Record<string, IconName> = {
  'expense-food-dining': 'restaurant-outline',
  'expense-transportation': 'car-outline',
  'expense-shopping': 'bag-handle-outline',
  'expense-housing-bills': 'home-outline',
  'expense-health': 'medkit-outline',
  'expense-personal-care': 'sparkles-outline',
  'expense-entertainment': 'film-outline',
  'expense-family': 'people-outline',
  'expense-education': 'school-outline',
  'expense-other': 'ellipsis-horizontal',
  'income-salary': 'cash-outline',
  'income-freelance': 'laptop-outline',
  'income-business': 'briefcase-outline',
  'income-interest': 'trending-up-outline',
  'income-gift': 'gift-outline',
  'income-other-income': 'add-circle-outline',
};

/** The icon of a top-level category. Subcategories use their parent's. */
export const categoryIcon = (topLevelId: string): IconName => ICONS[topLevelId] ?? 'pricetag-outline';

export const iconOf = ({ id, parent_id }: Pick<Category, 'id' | 'parent_id'>) =>
  categoryIcon(parent_id ?? id);
