import Constants from 'expo-constants';

const API_PORT = 8000;

/**
 * On a phone "localhost" means the phone itself. In development Expo knows the address of the
 * computer it runs on, and the API runs on that computer too.
 */
function resolveApiUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL;
  if (configured) return configured.replace(/\/+$/, '');

  if (__DEV__) {
    const host = Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost';
    return `http://${host}:${API_PORT}`;
  }
  throw new Error('EXPO_PUBLIC_API_URL must be set for production builds.');
}

export const API_URL = resolveApiUrl();
