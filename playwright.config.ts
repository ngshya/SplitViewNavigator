import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  forbidOnly: process.env['CI'] !== undefined,
  // Every test starts its own browser.
  fullyParallel: true,
  workers: 2,
  reporter: 'list',
});
