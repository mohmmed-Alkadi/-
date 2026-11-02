import { defineConfig } from '@playwright/test';

/**
 * Viewport/regression checks run against the production preview build.
 * Build first: `npm run build`, then `npm run test:e2e`.
 *
 * `channel: 'msedge'` uses the Edge installed on this machine so no browser
 * download is needed. Remove the channel (and run `npx playwright install`)
 * to use Playwright's bundled Chromium instead.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: process.env.BASE_URL ?? 'http://127.0.0.1:4173',
    channel: 'msedge',
    locale: 'ar',
    colorScheme: 'light',
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
