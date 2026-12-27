import { NotBuiltYet } from '@/components/ui/not-built-yet';
import { Screen } from '@/components/ui/screen';

export default function AnalyticsScreen() {
  return (
    <Screen title="Analytics">
      <NotBuiltYet phase={3}>
        See spending by category, income against expenses, and how your savings change.
      </NotBuiltYet>
    </Screen>
  );
}
