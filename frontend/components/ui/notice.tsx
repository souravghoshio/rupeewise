import { Text, View } from 'react-native';

/** Something to check that does not stop the user. For failures, use FormError. */
export function Notice({ children }: { children: string }) {
  return (
    <View accessibilityRole="alert" className="rounded-field border border-highlight bg-surface p-4">
      <Text className="text-sm leading-5 text-ink">{children}</Text>
    </View>
  );
}
