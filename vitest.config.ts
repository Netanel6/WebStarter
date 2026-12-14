import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      'server-only': fileURLToPath(
        new URL('./tests/support/server-only.ts', import.meta.url),
      ),
    },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.{ts,tsx,mjs}'],
    // Rules tests need the Firebase emulators; run them with npm run test:rules.
    exclude: ['tests/rules/**', '**/node_modules/**'],
    setupFiles: ['./tests/support/setup.ts'],
    restoreMocks: true,
  },
});
