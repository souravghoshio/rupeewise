import { Image, KeyboardAvoidingView, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RestoreBackup } from '@/features/backup/components/restore-backup';
import { ProfileForm } from '@/features/profile/components/profile-form';

/** Shown once, before the app is set up on this phone. Saving a name opens the app. */
export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" className="flex-1 bg-background">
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
          <View className="gap-2">
            <Image
              source={require('../assets/icon.png')}
              accessibilityIgnoresInvertColors
              style={{ width: 72, height: 72, borderRadius: 18 }}
            />
            <Text accessibilityRole="header" className="text-3xl font-bold text-primary">
              RupeeWise
            </Text>
            <Text className="text-base leading-6 text-ink-muted">
              Track your money without an account or internet. Everything you add stays on this
              phone.
            </Text>
          </View>
          <View className="gap-5">
            <ProfileForm submitLabel="Get started" />
          </View>
          <View className="gap-3">
            <Text className="text-center text-sm text-ink-muted">Used RupeeWise before?</Text>
            <RestoreBackup />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
