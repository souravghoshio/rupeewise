import { beforeEach, expect, test } from 'vitest';

import { fromPaise, toPaise } from '@/utils/money';

import { newPhone, type Phone } from './helpers';

let phone: Phone;
beforeEach(async () => {
  phone = await newPhone();
});

test('money survives the trip to paise and back', () => {
  for (const amount of ['0.00', '0.05', '-0.05', '10.50', '-1234.56', '999999999999.99']) {
    expect(fromPaise(toPaise(amount))).toBe(amount);
  }
  expect([toPaise('10'), toPaise('10.5'), toPaise('-0')]).toEqual([1000, 1050, 0]);
  expect(() => toPaise('1e5')).toThrow();
  expect(() => toPaise('1.234')).toThrow();
});

test('a new phone has the default categories and nothing else', async () => {
  expect(await phone.accountService.list()).toEqual([]);
  expect((await phone.transactionService.list({}, 1)).total).toBe(0);
  const categories = await phone.categoryService.list();
  expect(categories.filter((item) => !item.parent_id)).toHaveLength(16);
  expect(new Set(categories.map((item) => item.id)).size).toBe(categories.length);
  expect(phone.category('Groceries').parent_id).toBe(phone.category('Food & Dining').id);
});

test('balance follows income, expenses, transfers, edits and deletions', async () => {
  const bank = await phone.account({ type: 'SAVINGS', bank_name: 'SBI', opening_balance: '1000.10' });
  const cash = await phone.account();
  await phone.entry(bank.id, '500.20', 'Salary', { type: 'INCOME' });
  const spent = await phone.entry(bank.id, '0.30');
  const moved = await phone.transfer(bank.id, cash.id, '400');
  expect(await phone.balance(bank.id)).toBe('1100.00');
  expect(await phone.balance(cash.id)).toBe('400.00');

  await phone.transactionService.update(spent.id, { ...spent, amount: '100.30', account_id: cash.id });
  expect(await phone.balance(bank.id)).toBe('1100.30');
  expect(await phone.balance(cash.id)).toBe('299.70');

  await phone.transactionService.remove(spent.id);
  await phone.transferService.remove(moved.id);
  expect(await phone.balance(bank.id)).toBe('1500.30');
  expect(await phone.balance(cash.id)).toBe('0.00');
});

test('many small amounts add up exactly', async () => {
  const { id } = await phone.account();
  for (let count = 0; count < 30; count++) await phone.entry(id, '0.10');
  expect(await phone.balance(id)).toBe('-3.00');
});

test('a bank account needs a bank name', async () => {
  await expect(phone.account({ type: 'SAVINGS' })).rejects.toMatchObject({
    fields: [{ field: 'bank_name' }],
  });
  expect(await phone.accountService.list()).toEqual([]);
});

test('an account in use is archived, not deleted, and takes no new entries', async () => {
  const { id } = await phone.account({ opening_balance: '50' });
  const other = await phone.account();
  const entry = await phone.entry(id, '10');
  await expect(phone.accountService.remove(id)).rejects.toMatchObject({ code: 'account_in_use' });

  await phone.accountService.update(id, { is_active: false });
  expect(await phone.accountService.get(id)).toMatchObject({ is_active: false, name: 'Cash', balance: '40.00' });
  await expect(phone.entry(id, '1')).rejects.toMatchObject({ fields: [{ field: 'account_id' }] });
  await expect(phone.transfer(other.id, id, '1')).rejects.toThrow('archived');
  // What is already there can still be corrected.
  await phone.transactionService.update(entry.id, { ...entry, amount: '20' });
  expect(await phone.balance(id)).toBe('30.00');

  await phone.accountService.remove(other.id);
  expect(await phone.accountService.list()).toHaveLength(1);
});

test('an entry needs a category of its own type and a possible amount and date', async () => {
  const { id } = await phone.account();
  const salary = phone.category('Salary', 'INCOME').id;
  await expect(phone.entry(id, '1', 'Groceries', { category_id: salary })).rejects.toThrow('expense');
  await expect(phone.entry(id, '0')).rejects.toThrow();
  await expect(phone.entry(id, '1', 'Groceries', { occurred_on: '2026-02-30' })).rejects.toThrow();
  await expect(phone.transfer(id, id, '1')).rejects.toThrow('different account');
  expect(await phone.balance(id)).toBe('0.00');
});

test('category rules', async () => {
  const { categoryService, category } = phone;
  const food = category('Food & Dining');
  const add = (name: string, parent_id: string | null) =>
    categoryService.create({ name, type: 'EXPENSE', parent_id });
  await expect(add('GROCERIES', food.id)).rejects.toMatchObject({ code: 'category_exists' });
  await expect(add('Deeper', category('Groceries').id)).rejects.toThrow('cannot have');
  const pets = await add('Pets', null);
  await categoryService.rename(pets.id, 'PETS');
  await expect(categoryService.rename(pets.id, 'health')).rejects.toMatchObject({ code: 'category_exists' });
  await expect(categoryService.remove(food.id)).rejects.toThrow('subcategories');
  await phone.entry((await phone.account()).id, '5', 'Groceries', { category_id: pets.id });
  await expect(categoryService.remove(pets.id)).rejects.toMatchObject({ code: 'category_in_use' });
});

test('search, filters, order and pages', async () => {
  const cash = await phone.account();
  const card = await phone.account({ name: 'Card' });
  await phone.entry(cash.id, '30', 'Groceries', { merchant: '100% Fresh', occurred_on: '2026-01-01' });
  await phone.entry(cash.id, '10', 'Rent', { description: "Asha's flat", occurred_on: '2026-01-02' });
  await phone.entry(card.id, '20', 'Salary', { type: 'INCOME', occurred_on: '2026-01-03' });
  const amounts = async (filters: object) =>
    (await phone.transactionService.list(filters, 1)).items.map((item) => item.amount);

  expect(await amounts({})).toEqual(['20.00', '10.00', '30.00']);
  expect(await amounts({ sort: 'amount_high' })).toEqual(['30.00', '20.00', '10.00']);
  expect(await amounts({ search: '100%' })).toEqual(['30.00']);
  expect(await amounts({ search: '%' })).toEqual(['30.00']);
  expect(await amounts({ search: "asha's" })).toEqual(['10.00']);
  expect(await amounts({ search: 'dining' })).toEqual(['30.00']);
  expect(await amounts({ category_id: phone.category('Food & Dining').id })).toEqual(['30.00']);
  expect(await amounts({ type: 'EXPENSE', date_from: '2026-01-02', date_to: '2026-01-02' })).toEqual(['10.00']);
  expect(await amounts({ account_id: card.id })).toEqual(['20.00']);
  const second = await phone.transactionService.list({}, 2, 2);
  expect(second).toMatchObject({ total: 3, items: [{ amount: '30.00' }] });
});

test('writes started together take turns, and a failed one leaves nothing behind', async () => {
  const { id } = await phone.account();
  const results = await Promise.allSettled([
    phone.entry(id, '1'),
    phone.write(async (db) => {
      await db.runAsync("UPDATE accounts SET name = 'Broken'");
      throw new Error('stop');
    }),
    phone.entry(id, '2'),
  ]);
  expect(results.map((result) => result.status)).toEqual(['fulfilled', 'rejected', 'fulfilled']);
  expect(await phone.accountService.get(id)).toMatchObject({ name: 'Cash', balance: '-3.00' });
});

test('deletions are remembered for a later sync', async () => {
  const entry = await phone.entry((await phone.account()).id, '1');
  await phone.transactionService.remove(entry.id);
  const db = await phone.getDb();
  expect(await db.getAllAsync('SELECT table_name, id FROM deleted_records')).toEqual([
    { table_name: 'transactions', id: entry.id },
  ]);
});
