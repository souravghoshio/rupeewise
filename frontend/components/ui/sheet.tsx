import type { ReactNode } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type SheetProps = { title: string; visible: boolean; onClose: () => void; children: ReactNode };

/** A panel that slides up from the bottom. Tapping outside closes it. */
export function Sheet({ title, visible, onClose, children }: SheetProps) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={onClose}
          className="absolute inset-0 bg-ink opacity-40"
        />
        <View
          className="max-h-[80%] w-full max-w-2xl gap-4 self-center rounded-t-card bg-surface px-5 pt-5"
          style={{ paddingBottom: insets.bottom + 20 }}
        >
          <Text accessibilityRole="header" className="text-lg font-semibold text-ink">
            {title}
          </Text>
          {children}
        </View>
      </View>
    </Modal>
  );
}
