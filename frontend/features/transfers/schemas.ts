import { z } from 'zod';

import {
  optionalText,
  pastOrPresentDate,
  positiveMoney,
  requiredChoice,
} from '@/utils/form-schemas';

export const transferSchema = z
  .object({
    from_account_id: requiredChoice('Choose an account'),
    to_account_id: requiredChoice('Choose an account'),
    amount: positiveMoney,
    occurred_on: pastOrPresentDate,
    description: optionalText(500),
  })
  .refine((transfer) => transfer.from_account_id !== transfer.to_account_id, {
    path: ['to_account_id'],
    message: 'Choose a different account',
  });
