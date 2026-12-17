import { defineConfig } from '@playwright/test';

// Local stack: `scripts/e2e-up.sh` (Caddy on 127.0.0.1:8088, backend and AI behind it).
// Set CHROME_PATH to a local Chrome binary to avoid downloading Playwright's browser.
const chromePath = process.env.CHROME_PATH || undefined;

export default defineConfig({
  testDir: './e2e',
  testMatch: /.*\.spec\.ts$/,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  outputDir: process.env.PW_OUTPUT_DIR || 'test-results',
  reporter: [['list']],
  use: {
    baseURL: process.env.UX_TEST_URL || 'http://127.0.0.1:8088',
    headless: true,
    viewport: { width: 1280, height: 800 },
    launchOptions: chromePath ? { executablePath: chromePath } : {},
    trace: 'retain-on-failure',
  },
});
