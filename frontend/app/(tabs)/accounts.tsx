import { NotBuiltYet } from '@/components/ui/not-built-yet';
import { Screen } from '@/components/ui/screen';

export default function AccountsScreen() {
  return (
    <Screen title="Accounts">
      <NotBuiltYet phase={2}>
        Track bank accounts, cash and wallets, with balances worked out from your transactions.
      </NotBuiltYet>
    </Screen>
  );
}
