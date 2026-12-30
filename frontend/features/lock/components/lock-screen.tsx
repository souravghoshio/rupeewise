import { useCallback, useEffect, useState } from 'react';
import { Image, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { appLock } from '@/services/app-lock';

type LockScreenProps = { onUnlocked: () => void; isChecking?: boolean };

export function LockScreen({ onUnlocked, isChecking = false }: LockScreenProps) {
  const [isAsking, setIsAsking] = useState(false);

  const ask = useCallback(async () => {
    setIsAsking(true);
    const isUnlocked = await appLock.unlock();
    setIsAsking(false);
    if (isUnlocked) onUnlocked();
  }, [onUnlocked]);

  useEffect(() => {
    if (!isChecking) void ask();
  }, [isChecking, ask]);

  return (
    <View className="flex-1 items-center justify-center gap-8 bg-background px-6">
      <View className="items-center gap-3">
        <Image
          source={require('../../../assets/icon.png')}
          accessibilityIgnoresInvertColors
          style={{ width: 88, height: 88, borderRadius: 22 }}
        />
        <Text accessibilityRole="header" className="text-2xl font-bold text-primary">
          RupeeWise
        </Text>
        {!isChecking && (
          <Text className="text-center text-base text-ink-muted">
            Use your fingerprint or your phone's PIN
          </Text>
        )}
      </View>
      {!isChecking && (
        <View className="w-full max-w-sm">
          <Button label="Unlock" loading={isAsking} onPress={() => void ask()} />
        </View>
      )}
    </View>
  );
}
