import { router } from 'expo-router';
import { ActivityIndicator, Text } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { FormError } from '@/components/ui/form-error';
import { StackPage } from '@/components/ui/stack-page';
import { colors } from '@/constants/theme';
import { BillPhotoView } from '@/features/receipts/components/bill-photo-view';
import { ReceiptReview } from '@/features/receipts/components/receipt-review';
import { useBillScan } from '@/features/receipts/hooks';
import { useScannerKey } from '@/features/receipts/key-hooks';
import { goBack } from '@/utils/navigation';

export default function ScanBillScreen() {
  const scan = useBillScan();
  const { photo, receipt } = scan;
  const { data: keyHint } = useScannerKey();

  if (photo && scan.isReading) {
    return (
      <StackPage title="Scan bill">
        <BillPhotoView photo={photo} />
        <ActivityIndicator color={colors.primary} />
        <Text className="text-center text-base text-ink-muted">
          Reading your bill. This can take up to a minute.
        </Text>
      </StackPage>
    );
  }

  if (photo && receipt) {
    return (
      <StackPage title="Check the details">
        <BillPhotoView photo={photo} />
        <ReceiptReview
          key={receipt.id}
          receipt={receipt}
          onSaved={() => goBack('/transactions')}
        />
        <Button label="Use another photo" variant="secondary" onPress={scan.startOver} />
      </StackPage>
    );
  }

  if (keyHint === null) {
    return (
      <StackPage title="Scan bill">
        <EmptyState
          title="Set up the scanner first"
          message="Bills are read by Google Gemini with your own free key. It takes about two minutes, once."
          action={{ label: 'Add my key', onPress: () => router.push('/settings/scanner') }}
        />
        <Button
          label="Add the expense yourself"
          variant="secondary"
          onPress={() => router.replace('/transactions/new?type=EXPENSE')}
        />
      </StackPage>
    );
  }

  const problem = scan.error?.message;
  return (
    <StackPage title="Scan bill">
      {photo && <BillPhotoView photo={photo} />}
      <FormError message={problem} />
      {photo && problem && <Button label="Try this photo again" onPress={scan.retry} />}
      {!photo && (
        <Card>
          <Text className="text-lg font-semibold text-ink">Photograph the whole bill</Text>
          <Text className="text-base leading-6 text-ink-muted">
            Lay it flat in good light. You can check and change everything before it is saved.
          </Text>
        </Card>
      )}
      <Button
        label="Take a photo"
        variant={photo ? 'secondary' : 'primary'}
        onPress={() => scan.pick('camera')}
      />
      <Button
        label="Choose from gallery"
        variant="secondary"
        onPress={() => scan.pick('gallery')}
      />
      <Button
        label="Add the expense yourself"
        variant="secondary"
        onPress={() => router.replace('/transactions/new?type=EXPENSE')}
      />
      <Card>
        <Text className="text-base font-semibold text-ink">Where your photo goes</Text>
        <Text className="text-sm leading-5 text-ink-muted">
          The photo and the names of your expense categories are sent to Google Gemini, which reads
          the bill. On its free plan, Google may use them to improve its products, and its reviewers
          may see them. Do not scan bills with medical, bank or identity details. RupeeWise keeps
          the details it reads, but not the photo.
        </Text>
      </Card>
    </StackPage>
  );
}
