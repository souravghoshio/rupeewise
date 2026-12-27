const KEY = 'rupeewise.access_token';

/**
 * Browsers have no secure store. The web build is a development preview, so the token is kept
 * only until the tab closes.
 */
export const tokenStorage = {
  get: async () => window.sessionStorage.getItem(KEY),
  set: async (token: string) => window.sessionStorage.setItem(KEY, token),
  remove: async () => window.sessionStorage.removeItem(KEY),
};
