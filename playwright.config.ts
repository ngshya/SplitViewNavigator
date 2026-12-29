import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  forbidOnly: process.env['CI'] !== undefined,
  // When everything is broken, a few failures are enough to tell.
  maxFailures: process.env['CI'] === undefined ? 0 : 5,
  // Every test starts its own browser.
  fullyParallel: true,
  workers: 2,
  reporter: 'list',
});
