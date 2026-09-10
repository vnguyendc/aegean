import { defineConfig } from '@playwright/test';

const baseURL = process.env.AEGEAN_BASE_URL || 'http://127.0.0.1:5173';
const serverURL = new URL(baseURL);

export default defineConfig({
  testDir: './tests',
  testMatch: 'game.spec.js',
  fullyParallel: true,
  workers: 2,
  timeout: 30_000,
  use: {
    baseURL,
    channel: 'chrome',
    viewport: { width: 1440, height: 1000 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: `npm run dev -- --host ${serverURL.hostname} --port ${serverURL.port || '5173'} --strictPort`,
    url: baseURL,
    reuseExistingServer: true,
    timeout: 30_000,
  },
});
