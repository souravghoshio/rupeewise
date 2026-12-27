import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type AuthScreenProps = {
  title: string;
  error: string | null;
  children: ReactNode;
  footer: ReactNode;
};

export function AuthScreen({ title, error, children, footer }: AuthScreenProps) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-background"
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          paddingTop: insets.top + 24,
          paddingBottom: insets.bottom + 24,
        }}
      >
        <View className="w-full max-w-md gap-8 self-center px-6">
          <View className="gap-1">
            <Text className="text-3xl font-bold text-primary">RupeeWise</Text>
            <Text className="text-base text-ink-muted">Know your money. Own your choices.</Text>
          </View>
          <View className="gap-5">
            <Text accessibilityRole="header" className="text-xl font-semibold text-ink">
              {title}
            </Text>
            {error && (
              <View accessibilityRole="alert" className="rounded-field border border-danger p-4">
                <Text className="text-sm text-danger">{error}</Text>
              </View>
            )}
            {children}
          </View>
          {footer}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
