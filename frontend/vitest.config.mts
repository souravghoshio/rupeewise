import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

/** The tests run the real services and SQL in Node. Only the phone's own modules are replaced. */
export default defineConfig({
  resolve: {
    alias: {
      'expo-sqlite': path('./tests/fakes/expo-sqlite.ts'),
      'expo-crypto': path('./tests/fakes/expo-crypto.ts'),
      '@/services/secret-storage': path('./tests/fakes/secret-storage.ts'),
      '@/services/text-files': path('./tests/fakes/text-files.ts'),
      '@': path('.'),
    },
  },
  test: { include: ['tests/**/*.test.ts'] },
});
