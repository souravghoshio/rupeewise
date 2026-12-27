import { useState } from 'react';
import { Image, Pressable, Text } from 'react-native';

import type { BillPhoto } from '@/features/receipts/photo';

/** A short preview that opens to full width, so small print can be compared with the form. */
export function BillPhotoView({ photo }: { photo: BillPhoto }) {
  const [isLarge, setIsLarge] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={isLarge ? 'Make the photo smaller' : 'Make the photo larger'}
      onPress={() => setIsLarge(!isLarge)}
      className="gap-2"
    >
      <Image
        source={{ uri: photo.uri }}
        accessibilityLabel="Your bill"
        resizeMode="contain"
        className="w-full rounded-card bg-mint"
        style={isLarge ? { aspectRatio: photo.aspectRatio } : { height: 200 }}
      />
      <Text className="text-center text-sm text-ink-muted">
        {isLarge ? 'Tap to make it smaller' : 'Tap to make it larger'}
      </Text>
    </Pressable>
  );
}
