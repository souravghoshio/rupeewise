import type { SelectOption } from '@/components/ui/select';
import type { Account } from '@/types/finance';
import { formatMoney } from '@/utils/money';

/** Active accounts, plus one archived account if it is already in use by what is being edited. */
export function accountOptions(accounts: Account[], alsoInclude?: string): SelectOption[] {
  return accounts
    .filter((account) => account.is_active || account.id === alsoInclude)
    .map((account) => ({
      value: account.id,
      label: account.is_active ? account.name : `${account.name} (archived)`,
      hint: formatMoney(account.balance),
    }));
}
