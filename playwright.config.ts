// End-to-end tests (P9-T03, D-101): Playwright against the Vite dev server in mock mode.
// Uses the system Google Chrome (channel "chrome"), so no browser download is needed.
// Each test gets a fresh browser context: empty localStorage, so the mock data starts from the seed.
import { defineConfig, devices } from '@playwright/test'

const PORT = 5179

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  // The mock API adds 300 ms per call; parallel workers on one dev server need some slack.
  expect: { timeout: 10_000 },
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: 'chrome',
    // A non-Pakistan browser timezone proves policy decisions use Asia/Karachi (D-050).
    timezoneId: 'America/Los_Angeles',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], channel: 'chrome' },
      grepInvert: /@mobile/,
    },
    {
      name: 'mobile',
      use: { ...devices['Pixel 7'], channel: 'chrome' },
      grep: /@mobile/,
    },
  ],
  webServer: {
    command: `pnpm exec vite --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    // E2E runs against a running Django backend with test data (D-105); not wired up yet.
    env: { VITE_API_BASE_URL: 'http://localhost:8000/api/v1' },
  },
})
