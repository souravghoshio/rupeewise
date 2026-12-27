import type { IsoDate, Money } from '@/types/finance';

export type ReceiptItem = { name: string; quantity: string | null; amount: Money | null };

/** What the scanner read from a photo. Anything it was not sure about is null. */
export type Receipt = {
  id: string;
  status: 'UPLOADED' | 'PROCESSING' | 'NEEDS_REVIEW' | 'CONFIRMED' | 'FAILED';
  failure_reason: string | null;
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
