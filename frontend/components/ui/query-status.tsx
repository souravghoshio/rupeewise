import { ActivityIndicator, Text } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { colors } from '@/constants/theme';

type QueryStatusProps = { error: Error | null; onRetry: () => void };

/** What to show while there is no data yet: a spinner, or the problem with a way to retry. */
export function QueryStatus({ error, onRetry }: QueryStatusProps) {
  if (!error) return <ActivityIndicator className="py-8" color={colors.primary} />;
  return (
    <Card>
      <Text className="text-base text-danger">{error.message}</Text>
      <Button label="Try again" variant="secondary" onPress={onRetry} />
    </Card>
  );
}
