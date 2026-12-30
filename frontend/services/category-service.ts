import { randomUUID } from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import { getDb, write } from '@/database/connection';
import { categoryRepository } from '@/repositories/category-repository';
import type { Category, EntryType } from '@/types/finance';
import { AppError, invalidField, notFound } from '@/utils/app-error';

export type CategoryInput = Omit<Category, 'id'>;

async function find(db: SQLiteDatabase, id: string): Promise<Category> {
  const category = await categoryRepository.get(db, id);
  if (!category) throw notFound('Category');
  return category;
}

async function requireFreeName(db: SQLiteDatabase, category: Category) {
  if (await categoryRepository.findNamesake(db, category)) {
    throw new AppError('category_exists', 'You already have a category with this name here.');
  }
}

export async function requireCategory(db: SQLiteDatabase, id: string, type: EntryType) {
  if ((await find(db, id)).type !== type) {
    throw invalidField('category_id', `Choose an ${type.toLowerCase()} category`);
  }
}

export const categoryService = {
  list: async () => categoryRepository.list(await getDb()),

  create: (input: CategoryInput) =>
    write(async (db) => {
      const category = { ...input, id: randomUUID() };
      if (input.parent_id) {
        const parent = await find(db, input.parent_id);
        if (parent.parent_id) {
          throw invalidField('parent_id', 'A subcategory cannot have subcategories');
        }
        if (parent.type !== input.type) {
          throw invalidField('type', "Must match the parent category's type");
        }
      }
      await requireFreeName(db, category);
      await categoryRepository.insert(db, category, new Date().toISOString());
      return category;
    }),

  rename: (id: string, name: string) =>
    write(async (db) => {
      const category = { ...(await find(db, id)), name };
      await requireFreeName(db, category);
      await categoryRepository.rename(db, id, name, new Date().toISOString());
      return category;
    }),

  remove: (id: string) =>
    write(async (db) => {
      await find(db, id);
      if (await categoryRepository.hasSubcategories(db, id)) {
        throw new AppError('category_has_subcategories', 'Delete its subcategories first.');
      }
      if (await categoryRepository.isUsed(db, id)) {
        throw new AppError(
          'category_in_use',
          'This category is used by transactions, so it cannot be deleted.',
        );
      }
      await categoryRepository.remove(db, id);
    }),
};
