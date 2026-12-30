import { getDocumentAsync } from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';
import { Platform } from 'react-native';

import { AppError } from '@/utils/app-error';

/** Writes a file and opens the phone's share sheet for it. See text-files.web.ts for browsers. */
export async function shareTextFile(name: string, mimeType: string, text: string): Promise<void> {
  // The app that receives a file may still be reading it after the share sheet has closed, so old
  // files are cleared just before the next one.
  const folder = new Directory(Paths.cache, 'exports');
  if (folder.exists) folder.delete();
  folder.create();
  const file = new File(folder, name);
  await file.write(text);
  await shareAsync(file.uri, { mimeType, dialogTitle: name });
}

/** Returns null if the user closed the picker without choosing. */
export async function pickTextFile(): Promise<string | null> {
  // Android reads the chosen file where it is. The picker's own copy goes to a folder that Expo Go
  // does not let a project read. iOS needs the copy, because access to the original ends.
  const isCopy = Platform.OS !== 'android';
  // Drive and other apps do not agree on a type for .json files, so every file can be chosen.
  const result = await getDocumentAsync({ type: '*/*', copyToCacheDirectory: isCopy });
  if (result.canceled) return null;
  const file = new File(result.assets[0].uri);
  let text: string;
  try {
    text = await file.text();
  } catch {
    throw new AppError(
      'file_not_readable',
      'This file could not be opened. If it is in Google Drive, check your internet, or download it to the phone and choose it from there.',
    );
  }
  // Without a copy this is the user's own file, which must stay.
  if (isCopy) file.delete();
  return text;
}
