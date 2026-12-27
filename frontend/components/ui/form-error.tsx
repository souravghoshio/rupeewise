import { Text, View } from 'react-native';

export function FormError({ message }: { message: string | null | undefined }) {
  if (!message) return null;
  return (
    <View accessibilityRole="alert" className="rounded-field border border-danger p-4">
      <Text className="text-sm text-danger">{message}</Text>
    </View>
  );
}
