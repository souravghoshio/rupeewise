import { router } from 'expo-router';

import { Button } from '@/components/ui/button';
import { NotBuiltYet } from '@/components/ui/not-built-yet';
import { StackPage } from '@/components/ui/stack-page';

export default function ScanBillScreen() {
  return (
    <StackPage title="Scan bill">
      <NotBuiltYet phase={4}>
        Photograph a bill and check the details before saving it as an expense.
      </NotBuiltYet>
      <Button
        label="Add the expense yourself"
        onPress={() => router.replace('/transactions/new?type=EXPENSE')}
      />
    </StackPage>
  );
}
