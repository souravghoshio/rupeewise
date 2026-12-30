import { getDocumentAsync } from 'expo-document-picker';

export async function shareTextFile(name: string, mimeType: string, text: string): Promise<void> {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: mimeType }));
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}

export async function pickTextFile(): Promise<string | null> {
  const result = await getDocumentAsync({ type: '*/*', base64: false });
  return result.canceled ? null : result.assets[0].file!.text();
}
