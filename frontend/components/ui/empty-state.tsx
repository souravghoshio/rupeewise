import { Text } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

type EmptyStateProps = {
  title: string;
  message: string;
  action?: { label: string; onPress: () => void };
};

export function EmptyState({ title, message, action }: EmptyStateProps) {
  return (
    <Card>
      <Text className="text-lg font-semibold text-ink">{title}</Text>
      <Text className="text-base leading-6 text-ink-muted">{message}</Text>
      {action && <Button label={action.label} onPress={action.onPress} />}
    </Card>
  );
}
