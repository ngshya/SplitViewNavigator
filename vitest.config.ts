import { defineConfig } from 'vitest/config';

export default defineConfig({
  // The browser tests in tests/e2e belong to Playwright.
  test: { include: ['tests/*.test.ts'] },
});
