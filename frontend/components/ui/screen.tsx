import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Standard page inside the tabs: safe top edge, title, scrolling content. */
export function Screen({ title, children }: { title: string; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{ paddingTop: insets.top + 20, paddingBottom: 32 }}
    >
      <View className="w-full max-w-2xl gap-5 self-center px-5">
        <Text accessibilityRole="header" className="text-3xl font-bold text-ink">
          {title}
        </Text>
        {children}
      </View>
    </ScrollView>
  );
}
