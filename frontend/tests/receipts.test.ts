import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import type { TransactionInput } from '@/types/finance';

import { newPhone, type Phone } from './helpers';

// Google is never contacted: `fetch` is replaced in every test.

const BILL = {
  is_bill: true, currency: 'INR', merchant: ' More Supermarket ', bill_date: '2026-01-15',
  total: 215.25, tax: 10.25, category: 'Groceries',
  items: [
    { name: 'Rice', quantity: 2, amount: 150.1 },
    { name: 'Milk', quantity: 1, amount: 54.9 },
  ],
};

const answer = (bill: object) =>
  new Response(
    JSON.stringify({
      status: 'completed',
      steps: [
        { type: 'thought' },
        { type: 'model_output', content: [{ type: 'text', text: JSON.stringify(bill) }] },
      ],
    }),
  );

const google = vi.fn<typeof fetch>();
let phone: Phone;

beforeEach(async () => {
  phone = await newPhone();
  await phone.secretStorage.set('gemini_api_key', 'test-key');
  google.mockReset();
  vi.stubGlobal('fetch', google);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test('a bill is read, checked by the user, and added once', async () => {
  google.mockResolvedValueOnce(answer(BILL));
  const receipt = await phone.receiptService.read('photo');
  expect(receipt).toMatchObject({
    merchant: 'More Supermarket',
    bill_date: '2026-01-15',
    total_amount: '215.25',
    tax_amount: '10.25',
    line_items: [
      { name: 'Rice', quantity: '2', amount: '150.10' },
      { name: 'Milk', quantity: '1', amount: '54.90' },
    ],
    total_matches_items: true,
    suggested_category_id: phone.category('Groceries').id,
    suggested_parent_category_id: phone.category('Food & Dining').id,
    possible_duplicate: null,
  });
  expect((await phone.transactionService.list({}, 1)).total).toBe(0);

  // The same photo is not sent twice.
  expect((await phone.receiptService.read('photo')).id).toBe(receipt.id);
  expect(google).toHaveBeenCalledTimes(1);

  const account = await phone.account();
  const input: TransactionInput = {
    type: 'EXPENSE', amount: '215', account_id: account.id,
    category_id: receipt.suggested_category_id!, occurred_on: '2026-01-15',
    description: null, merchant: 'More',
  };
  const saved = await phone.receiptService.confirm(receipt.id, input);
  expect(await phone.balance(account.id)).toBe('-215.00');
  await expect(phone.receiptService.confirm(receipt.id, input)).rejects.toThrow('already added');
  await expect(phone.receiptService.read('photo')).rejects.toThrow('already added');

  // Deleting the expense frees the photo.
  await phone.transactionService.remove(saved.id);
  google.mockResolvedValueOnce(answer(BILL));
  await phone.receiptService.read('photo');
});

test('the request carries the key only in its header', async () => {
  google.mockResolvedValueOnce(answer(BILL));
  await phone.receiptService.read('photo');
  const [url, init] = google.mock.calls[0];
  expect(init?.headers).toMatchObject({ 'x-goog-api-key': 'test-key' });
  expect(`${url}${init?.body}`).not.toContain('test-key');
  const body = JSON.parse(init?.body as string);
  expect(body).toMatchObject({ model: 'gemini-3.1-flash-lite', store: false });
  expect(body.input[1]).toEqual({ type: 'image', data: 'photo', mime_type: 'image/jpeg' });
  expect(body.response_format.schema.properties.category.enum).toContain('Groceries');
});

test('doubtful details are left empty', async () => {
  google.mockResolvedValueOnce(
    answer({ ...BILL, total: -5, tax: -1, bill_date: '2026-02-30', category: 'Rockets' }),
  );
  expect(await phone.receiptService.read('photo')).toMatchObject({
    total_amount: null, tax_amount: null, bill_date: null, suggested_category_id: null,
    total_matches_items: null,
  });
});

test('a total that does not add up and a likely duplicate are pointed out', async () => {
  await phone.entry((await phone.account()).id, '999', 'Rent', { merchant: 'Landlord' });
  google.mockResolvedValueOnce(answer({ ...BILL, total: 999 }));
  expect(await phone.receiptService.read('photo')).toMatchObject({
    total_matches_items: false, possible_duplicate: { merchant: 'Landlord' },
  });
});

test.each([
  [{ ...BILL, is_bill: false }, 'does not look like a bill'],
  [{ ...BILL, currency: 'USD' }, 'in USD'],
  [{ ...BILL, total: null, merchant: null, items: [] }, 'could not be read'],
])('a bill that cannot be used is explained', async (bill, message) => {
  google.mockResolvedValueOnce(answer(bill));
  await expect(phone.receiptService.read('photo')).rejects.toThrow(message);
});

test('the next model is asked when one is overloaded, retired or used up', async () => {
  google
    .mockResolvedValueOnce(new Response('', { status: 503 }))
    .mockResolvedValueOnce(new Response('', { status: 404 }))
    .mockResolvedValueOnce(new Response('', { status: 429 }))
    .mockResolvedValueOnce(answer(BILL));
  await phone.receiptService.read('photo');
  const models = google.mock.calls.map(([, init]) => JSON.parse(init?.body as string).model);
  expect(new Set(models).size).toBe(4);
});

test('overloaded models are asked once more, and then it gives up', async () => {
  vi.useFakeTimers();
  google.mockImplementation(async () => new Response('', { status: 503 }));
  const reading = expect(phone.receiptService.read('photo')).rejects.toThrow('busy');
  await vi.runAllTimersAsync();
  await reading;
  expect(google).toHaveBeenCalledTimes(8);
});

test('without internet it says so straight away', async () => {
  google.mockRejectedValue(new TypeError('Network request failed'));
  await expect(phone.receiptService.read('photo')).rejects.toThrow('needs internet');
  expect(google).toHaveBeenCalledTimes(1);
});

test('a key is saved only if Google accepts it', async () => {
  await phone.scannerKey.remove();
  await expect(phone.receiptService.read('photo')).rejects.toMatchObject({ code: 'scanner_not_set_up' });
  google.mockResolvedValueOnce(new Response('{"reason":"API_KEY_INVALID"}', { status: 400 }));
  await expect(phone.scannerKey.save('wrong')).rejects.toThrow('did not accept');
  expect(await phone.scannerKey.hint()).toBeNull();
  google.mockResolvedValueOnce(new Response('{}'));
  await phone.scannerKey.save('good-key-1234');
  expect(await phone.scannerKey.hint()).toBe('1234');
});
