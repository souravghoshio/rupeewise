import { NotBuiltYet } from '@/components/ui/not-built-yet';
import { Screen } from '@/components/ui/screen';

export default function TransactionsScreen() {
  return (
    <Screen title="Transactions">
      <NotBuiltYet phase={2}>
        Add income and expenses, then search and filter everything in one list.
      </NotBuiltYet>
    </Screen>
  );
}
