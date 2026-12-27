import { Text } from 'react-native';

import { Card } from '@/components/ui/card';

/** Says plainly that a section is still to come, instead of showing made-up figures. */
export function NotBuiltYet({ phase, children }: { phase: number; children: string }) {
  return (
    <Card>
      <Text className="text-sm font-semibold text-secondary">Coming in Phase {phase}</Text>
      <Text className="text-base leading-6 text-ink-muted">{children}</Text>
    </Card>
  );
}
