import { getDocumentAsync } from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';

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
  // Drive and other apps do not agree on a type for .json files, so every file can be chosen.
  const result = await getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  if (result.canceled) return null;
  const file = new File(result.assets[0].uri);
  const text = await file.text();
  file.delete();
  return text;
}
