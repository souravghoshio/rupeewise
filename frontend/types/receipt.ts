import type { IsoDate, Money } from '@/types/finance';

/** Exactly what the AI provider saw. receipt-service.ts decides what can be trusted. */
export type BillReading = {
  is_bill: boolean;
  currency: string | null;
  merchant: string | null;
  bill_date: string | null;
  total: number | null;
  tax: number | null;
  /** An amount is for the whole line, not for one piece. It is negative for a discount. */
  items: { name: string; quantity: number | null; amount: number | null }[];
  category_name: string | null;
};

export type ReceiptItem = { name: string; quantity: string | null; amount: Money | null };

/** What the scanner read from a photo. Anything it was not sure about is null. */
export type Receipt = {
  id: string;
  merchant: string | null;
  bill_date: IsoDate | null;
  total_amount: Money | null;
  tax_amount: Money | null;
  line_items: ReceiptItem[];
  /** null when it cannot be checked. */
  total_matches_items: boolean | null;
  suggested_category_id: string | null;
  suggested_parent_category_id: string | null;
  possible_duplicate: { id: string; merchant: string | null; category_name: string } | null;
};
