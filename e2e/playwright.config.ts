import { defineConfig, devices } from '@playwright/test';

const BASE_URL = process.env.E2E_BASE_URL ?? 'http://localhost:8080';

const TEST_TIMEOUT_MS = 150_000;

const EXPECT_TIMEOUT_MS = 20_000;

const MEDIA_VIEWPORT = { width: 1440, height: 900 };

const MEDIA_DEVICE_SCALE_FACTOR = 2;

const CI_RETRIES = 1;

const NO_RETRIES = 0;

export default defineConfig({
  testDir: './tests',
  outputDir: './.artifacts/results',
  timeout: TEST_TIMEOUT_MS,
  expect: { timeout: EXPECT_TIMEOUT_MS },
  retries: process.env.CI ? CI_RETRIES : NO_RETRIES,
  reporter: process.env.CI ? [['github'], ['html', { outputFolder: './.artifacts/report', open: 'never' }]] : 'list',
  use: { baseURL: BASE_URL, trace: 'retain-on-failure', colorScheme: 'dark' },
  projects: [
    {
      name: 'smoke',
      testMatch: /smoke\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'media',
      testMatch: /media\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        viewport: MEDIA_VIEWPORT,
        deviceScaleFactor: MEDIA_DEVICE_SCALE_FACTOR,
        video: { mode: 'on', size: MEDIA_VIEWPORT },
      },
    },
  ],
});
