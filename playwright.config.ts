import { defineConfig } from '@playwright/test';
/* Runs against the real Worker and a local database, exactly like `npm run serve`. */
export default defineConfig({
  testDir: 'e2e', timeout: 120_000, workers: 3, fullyParallel: true, reporter: 'list',
  use: { baseURL: 'http://localhost:8787', viewport: { width: 390, height: 844 }, trace: 'retain-on-failure' },
  webServer: { command: 'node scripts/serve.mjs --local', url: 'http://localhost:8787/api/health', reuseExistingServer: true, timeout: 180_000 },
});
