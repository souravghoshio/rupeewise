import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Keeps the end of a tab's content clear of the floating Add button. */
export const TAB_BOTTOM_SPACE = 104;

export function ScreenTitle({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" className="text-3xl font-bold text-ink">
      {children}
    </Text>
  );
}

/** Standard page inside the tabs: safe top edge, title, scrolling content. */
export function Screen({ title, children }: { title: string; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{ paddingTop: insets.top + 20, paddingBottom: TAB_BOTTOM_SPACE }}
    >
      <View className="w-full max-w-2xl gap-5 self-center px-5">
        <ScreenTitle>{title}</ScreenTitle>
        {children}
      </View>
    </ScrollView>
  );
}
