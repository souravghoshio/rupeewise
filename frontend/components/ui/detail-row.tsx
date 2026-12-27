import { Text, View } from 'react-native';

export function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between gap-4 py-1">
      <Text className="text-base text-ink-muted">{label}</Text>
      <Text selectable className="flex-1 text-right text-base text-ink">
        {value}
      </Text>
    </View>
  );
}
