import type { SQLiteDatabase } from 'expo-sqlite';

import type { Category } from '@/types/finance';

const COLUMNS = 'id, parent_id, type, name';

export const categoryRepository = {
  list: (db: SQLiteDatabase) =>
    db.getAllAsync<Category>(`SELECT ${COLUMNS} FROM categories ORDER BY lower(name), id`),

  get: (db: SQLiteDatabase, id: string) =>
    db.getFirstAsync<Category>(`SELECT ${COLUMNS} FROM categories WHERE id = ?`, id),

  /** Another category with this name in the same place. Capital letters make no difference. */
  findNamesake: (db: SQLiteDatabase, { id, parent_id, type, name }: Category) =>
    db.getFirstAsync<Category>(
      `SELECT ${COLUMNS} FROM categories
       WHERE parent_id IS ? AND type = ? AND lower(name) = lower(?) AND id <> ?`,
      parent_id,
      type,
      name,
      id,
    ),

  async insert(db: SQLiteDatabase, category: Category, now: string) {
    await db.runAsync(
      `INSERT INTO categories (${COLUMNS}, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`,
      category.id,
      category.parent_id,
      category.type,
      category.name,
      now,
      now,
    );
  },

  async rename(db: SQLiteDatabase, id: string, name: string, now: string) {
    await db.runAsync('UPDATE categories SET name = ?, updated_at = ? WHERE id = ?', name, now, id);
  },

  async hasSubcategories(db: SQLiteDatabase, id: string): Promise<boolean> {
    const row = await db.getFirstAsync('SELECT 1 FROM categories WHERE parent_id = ? LIMIT 1', id);
    return row !== null;
  },

  async isUsed(db: SQLiteDatabase, id: string): Promise<boolean> {
    const row = await db.getFirstAsync(
      'SELECT 1 FROM transactions WHERE category_id = ? LIMIT 1',
      id,
    );
    return row !== null;
  },

  async remove(db: SQLiteDatabase, id: string) {
    await db.runAsync('DELETE FROM categories WHERE id = ?', id);
  },
};
