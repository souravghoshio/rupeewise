import { z } from 'zod';

import { needsBankName } from '@/features/accounts/account-types';
import { optionalText, requiredText, signedMoney } from '@/utils/form-schemas';

export const accountSchema = z
  .object({
    type: z.enum(['SAVINGS', 'CURRENT', 'CASH', 'WALLET', 'OTHER']),
    name: requiredText(100, 'Enter a name'),
    bank_name: optionalText(100),
    opening_balance: signedMoney,
  })
  .refine((account) => account.bank_name || !needsBankName(account.type), {
    path: ['bank_name'],
    message: 'Enter the bank name',
  });
