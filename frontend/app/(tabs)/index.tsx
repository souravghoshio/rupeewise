import { NotBuiltYet } from '@/components/ui/not-built-yet';
import { Screen } from '@/components/ui/screen';
import { useCurrentUser } from '@/features/auth/hooks';

export default function HomeScreen() {
  const { data: user } = useCurrentUser();
  return (
    <Screen title={user ? `Hello, ${user.full_name}` : 'Hello'}>
      <NotBuiltYet phase={3}>
        Your total balance, this month's income and spending, and recent transactions.
      </NotBuiltYet>
    </Screen>
  );
}
