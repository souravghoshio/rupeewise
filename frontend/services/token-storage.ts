import * as SecureStore from 'expo-secure-store';

const KEY = 'rupeewise.access_token';

/** Keychain on iOS, Keystore-backed storage on Android. See token-storage.web.ts for browsers. */
export const tokenStorage = {
  get: () => SecureStore.getItemAsync(KEY),
  set: (token: string) => SecureStore.setItemAsync(KEY, token),
  remove: () => SecureStore.deleteItemAsync(KEY),
};
