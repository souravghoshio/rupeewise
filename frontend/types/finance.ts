/** Text such as "1500.50", so no amount is ever rounded on its way to the screen. */
export type Money = string;
/** A calendar date without a time: "2026-01-15". */
export type IsoDate = string;
/** Both dates are included. */
export type DateRange = { date_from: IsoDate; date_to: IsoDate };

export type EntryType = 'INCOME' | 'EXPENSE';
export type AccountType = 'SAVINGS' | 'CURRENT' | 'CASH' | 'WALLET' | 'OTHER';

export type Account = {
  id: string;
  name: string;
  bank_name: string | null;
  type: AccountType;
  opening_balance: Money;
  balance: Money;
  currency: string;
  is_active: boolean;
  created_at: string;
};

export type Category = {
  id: string;
  parent_id: string | null;
  type: EntryType;
  name: string;
};

export type Transaction = {
  id: string;
  type: EntryType;
  amount: Money;
  occurred_on: IsoDate;
  description: string | null;
  merchant: string | null;
  account_id: string;
  account_name: string;
  category_id: string;
  category_name: string;
  parent_category_id: string | null;
  parent_category_name: string | null;
  created_at: string;
  updated_at: string;
};

export type Transfer = {
  id: string;
  from_account_id: string;
  from_account_name: string;
  to_account_id: string;
  to_account_name: string;
  amount: Money;
  occurred_on: IsoDate;
  description: string | null;
  created_at: string;
};

export type AccountInput = Pick<Account, 'name' | 'bank_name' | 'type' | 'opening_balance'>;

export type TransactionInput = Pick<
  Transaction,
  'type' | 'amount' | 'account_id' | 'category_id' | 'occurred_on' | 'description' | 'merchant'
>;

export type TransferInput = Pick<
  Transfer,
  'from_account_id' | 'to_account_id' | 'amount' | 'occurred_on' | 'description'
>;

export type TransactionSort = 'newest' | 'oldest' | 'amount_high' | 'amount_low';

export type TransactionFilters = {
  search?: string;
  type?: EntryType;
  account_id?: string;
  category_id?: string;
  date_from?: IsoDate;
  date_to?: IsoDate;
  sort?: TransactionSort;
};

export type Page<T> = {
  items: T[];
  total: number;
  page: number;
  page_size: number;
};
