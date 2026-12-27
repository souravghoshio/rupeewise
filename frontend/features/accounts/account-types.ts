import type { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

import type { AccountType } from '@/types/finance';

type AccountTypeInfo = { label: string; icon: ComponentProps<typeof Ionicons>['name'] };

export const ACCOUNT_TYPES: Record<AccountType, AccountTypeInfo> = {
  SAVINGS: { label: 'Savings account', icon: 'business-outline' },
  CURRENT: { label: 'Current account', icon: 'briefcase-outline' },
  CASH: { label: 'Cash', icon: 'cash-outline' },
  WALLET: { label: 'Digital wallet', icon: 'phone-portrait-outline' },
  OTHER: { label: 'Other', icon: 'ellipsis-horizontal-circle-outline' },
};

export const needsBankName = (type: string) => type === 'SAVINGS' || type === 'CURRENT';
