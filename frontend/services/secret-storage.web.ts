import type { SecretName } from '@/services/secret-storage';

const keyFor = (name: SecretName) => `rupeewise.${name}`;

/**
 * Browsers have no secure store. The web build is a development preview, so secrets are kept only
 * until the tab closes.
 */
export const secretStorage = {
  get: async (name: SecretName) => window.sessionStorage.getItem(keyFor(name)),
  set: async (name: SecretName, value: string) =>
    window.sessionStorage.setItem(keyFor(name), value),
  remove: async (name: SecretName) => window.sessionStorage.removeItem(keyFor(name)),
};
