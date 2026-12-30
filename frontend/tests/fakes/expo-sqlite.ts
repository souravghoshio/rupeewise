import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

type Named = Record<string, SQLInputValue>;
type Params = SQLInputValue[] | [SQLInputValue[]] | [Named];

/** The part of expo-sqlite the app uses, on Node's own SQLite. */
class FakeDatabase {
  private readonly db = new DatabaseSync(':memory:');

  private prepare(sql: string, params: Params) {
    const statement = this.db.prepare(sql);
    const [first] = params;
    const bound =
      first !== null && typeof first === 'object' && !ArrayBuffer.isView(first)
        ? Array.isArray(first)
          ? first
          : [first as Named]
        : params;
    return { statement, bound: bound as SQLInputValue[] };
  }

  async execAsync(sql: string) {
    this.db.exec(sql);
  }
  async runAsync(sql: string, ...params: Params) {
    const { statement, bound } = this.prepare(sql, params);
    return statement.run(...bound);
  }
  async getAllAsync(sql: string, ...params: Params) {
    const { statement, bound } = this.prepare(sql, params);
    return statement.all(...bound).map((row) => ({ ...row }));
  }
  async getFirstAsync(sql: string, ...params: Params) {
    return (await this.getAllAsync(sql, ...params))[0] ?? null;
  }
  async withTransactionAsync(task: () => Promise<void>) {
    try {
      await this.execAsync('BEGIN');
      await task();
      await this.execAsync('COMMIT');
    } catch (error) {
      if (this.db.isTransaction) await this.execAsync('ROLLBACK');
      throw error;
    }
  }
}

export const openDatabaseAsync = async () => new FakeDatabase();
