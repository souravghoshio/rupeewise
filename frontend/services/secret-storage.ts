import * as SecureStore from 'expo-secure-store';

export type SecretName = 'gemini_api_key' | 'app_lock';

const keyFor = (name: SecretName) => `rupeewise.${name}`;

/**
 * Encrypted by the phone's own key store, and never part of a backup file. See
 * secret-storage.web.ts for browsers.
 */
export const secretStorage = {
  get: (name: SecretName) => SecureStore.getItemAsync(keyFor(name)),
  set: (name: SecretName, value: string) => SecureStore.setItemAsync(keyFor(name), value),
  remove: (name: SecretName) => SecureStore.deleteItemAsync(keyFor(name)),
};
