import type { ReactNode } from 'react';
import { View } from 'react-native';

export function Card({ children }: { children: ReactNode }) {
  return <View className="gap-2 rounded-card border border-line bg-surface p-5">{children}</View>;
}
