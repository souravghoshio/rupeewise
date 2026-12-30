import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { newPhone, type Phone } from './helpers';

let phone: Phone;
beforeEach(async () => {
  phone = await newPhone();
  await phone.profileService.save({ full_name: 'Asha' });
});
afterEach(() => vi.useRealTimers());

async function fill({ account, entry, transfer, category, categoryService }: Phone) {
  const bank = await account({ type: 'SAVINGS', bank_name: 'SBI', opening_balance: '1000.10' });
  const cash = await account({ name: 'नकद "cash"' });
  const pets = await categoryService.create({
    name: 'Pets', type: 'EXPENSE', parent_id: category('Family').id,
  });
  await entry(bank.id, '12.34', 'Groceries', { category_id: pets.id, merchant: "Paws, 'n' claws" });
  await entry(bank.id, '5000', 'Salary', { type: 'INCOME' });
  await transfer(bank.id, cash.id, '99.99');
}

test('another phone gets exactly the same data', async () => {
  await fill(phone);
  await phone.secretStorage.set('gemini_api_key', 'very-secret');
  const before = await phone.backupService.build();
  await phone.backupService.save();
  const { name, text } = phone.files.shared.at(-1)!;
  expect(name).toMatch(/^rupeewise-backup-\d{4}-\d{2}-\d{2}\.json$/);
  expect(text).not.toContain('very-secret');

  const other = await newPhone();
  await other.entry((await other.account({ name: 'Old' })).id, '1');
  other.files.picked = text;
  await other.backupService.restore((await other.backupService.choose())!);
  const after = await other.backupService.build();
  expect(after.tables).toEqual(before.tables);
  expect(await other.profileService.get()).toEqual({ full_name: 'Asha' });
  expect((await other.accountService.list()).map((account) => account.balance)).toEqual([
    '5887.77', '99.99',
  ]);
});

test('a damaged or foreign file changes nothing', async () => {
  await fill(phone);
  const good = await phone.backupService.build();
  for (const text of ['', 'hello', '[]', '{"app":"Other"}', JSON.stringify({ ...good, tables: {} })]) {
    expect(() => phone.parseBackup(text)).toThrow('not a RupeeWise backup');
  }
  expect(() => phone.parseBackup(JSON.stringify({ ...good, schema_version: 99 }))).toThrow('newer');

  const damage = (change: (tables: typeof good.tables) => void) => {
    const copy = structuredClone(good);
    change(copy.tables);
    return copy;
  };
  for (const bad of [
    damage((tables) => (tables.transactions[0].amount = -5)),
    damage((tables) => (tables.transactions[0].amount = 'lots')),
    damage((tables) => (tables.accounts = [])),
    damage((tables) => tables.accounts.push(tables.accounts[0])),
  ]) {
    await expect(phone.backupService.restore(bad)).rejects.toThrow('damaged');
    expect((await phone.backupService.build()).tables).toEqual(good.tables);
  }
});

test('a reminder comes a week after the first change without a backup', async () => {
  const day = 24 * 60 * 60 * 1000;
  const start = Date.parse('2027-01-01T08:00:00Z');
  const isDueAfter = async (days: number) => {
    vi.setSystemTime(start + days * day);
    return (await phone.backupService.status()).is_due;
  };
  vi.useFakeTimers({ toFake: ['Date'], now: start });
  expect(await isDueAfter(30)).toBe(false);
  vi.setSystemTime(start);
  const { id } = await phone.account();
  await phone.entry(id, '1');
  expect(await isDueAfter(6)).toBe(false);
  expect(await isDueAfter(8)).toBe(true);
  await phone.backupService.save();
  expect(await isDueAfter(60)).toBe(false);
  await phone.entry(id, '2');
  expect(await isDueAfter(68)).toBe(true);
});

test('the spreadsheet file keeps awkward text in its own cell', async () => {
  const { id } = await phone.account();
  await phone.entry(id, '12.50', 'Groceries', { merchant: '=1+1', description: 'a, "b"' });
  await phone.backupService.exportCsv();
  const lines = phone.files.shared.at(-1)!.text.split('\r\n');
  expect(lines[1]).toBe(`2026-01-15,Expense,12.50,Food & Dining,Groceries,Cash,'=1+1,"a, ""b"""`);
});
