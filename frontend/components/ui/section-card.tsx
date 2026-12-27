import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { QueryStatus } from '@/components/ui/query-status';

type SectionCardProps<T> = {
  title: string;
  subtitle?: string;
  query: {
    data: T | undefined;
    error: Error | null;
    isPlaceholderData: boolean;
    refetch: () => unknown;
  };
  children: (data: T) => ReactNode;
};

/** A titled card for one query. Figures still belonging to the last period are dimmed. */
export function SectionCard<T>({ title, subtitle, query, children }: SectionCardProps<T>) {
  const { data, error, isPlaceholderData, refetch } = query;
  return (
    <Card>
      <Text accessibilityRole="header" className="text-lg font-semibold text-ink">
        {title}
      </Text>
      {subtitle && <Text className="text-sm text-ink-muted">{subtitle}</Text>}
      {data === undefined ? (
        <QueryStatus error={error} onRetry={refetch} />
      ) : (
        <View className={`gap-3 pt-1 ${isPlaceholderData ? 'opacity-40' : ''}`}>
          {children(data)}
        </View>
      )}
    </Card>
  );
}
