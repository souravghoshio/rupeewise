import type { Category, EntryType } from '@/types/finance';

const INCOME = ['Salary', 'Freelance', 'Business', 'Interest', 'Gift', 'Other income'];

const EXPENSE: Record<string, string[]> = {
  'Food & Dining': ['Groceries', 'Restaurants', 'Snacks', 'Food delivery'],
  Transportation: ['Bus', 'Auto', 'Cab', 'Fuel', 'Train'],
  Shopping: ['Clothes', 'Electronics', 'Accessories'],
  'Housing & Bills': ['Rent', 'Electricity', 'Internet', 'Mobile'],
  Health: ['Medicines', 'Doctor', 'Fitness'],
  'Personal Care': ['Skincare', 'Haircare', 'Grooming'],
  Entertainment: ['Movies', 'Subscriptions', 'Games'],
  Family: ['Household contribution', 'Gifts', 'Family purchases'],
  Education: ['Books', 'Courses', 'Learning'],
  Other: ['Miscellaneous'],
};

const slug = (text: string) => text.toLowerCase().replace(/[^a-z]+/g, '-');

/**
 * Ids are the same on every phone, so merging two phones will not double these categories. They
 * also give each one its icon, whatever the user renames it to. Parents come before children.
 */
export function defaultCategories(): Category[] {
  const category = (type: EntryType, name: string, parent?: Category): Category => ({
    id: parent ? `${parent.id}-${slug(name)}` : `${type.toLowerCase()}-${slug(name)}`,
    parent_id: parent?.id ?? null,
    type,
    name,
  });
  const income = INCOME.map((name) => category('INCOME', name));
  const expense = Object.entries(EXPENSE).flatMap(([name, children]) => {
    const parent = category('EXPENSE', name);
    return [parent, ...children.map((child) => category('EXPENSE', child, parent))];
  });
  return [...income, ...expense];
}
