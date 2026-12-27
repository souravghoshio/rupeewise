import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

export type BillPhoto = { uri: string; base64: string; aspectRatio: number };
export type PhotoSource = 'camera' | 'gallery';

/** Sharp enough for small print, and a fraction of what a phone camera produces. */
const MAX_SIDE = 2000;

/** Returns null if the user closed the camera or gallery without choosing. */
export async function getBillPhoto(source: PhotoSource): Promise<BillPhoto | null> {
  if (source === 'camera') {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) {
      throw new Error(
        'RupeeWise cannot use the camera. Allow it in your phone settings, or choose a photo instead.',
      );
    }
  }
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'] };
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled) return null;
  return shrink(result.assets[0].uri);
}

/** Saving the picture again as a new JPEG also leaves out the location and other hidden details. */
async function shrink(uri: string): Promise<BillPhoto> {
  try {
    const context = ImageManipulator.manipulate(uri, { maxWidth: MAX_SIDE, maxHeight: MAX_SIDE });
    const image = await context.renderAsync();
    const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true });
    return {
      uri: saved.uri,
      base64: saved.base64!,
      aspectRatio: saved.width / saved.height,
    };
  } catch {
    throw new Error('This photo could not be opened. Please try another one.');
  }
}
