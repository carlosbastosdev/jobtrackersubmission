import { defineConfig, devices } from '@playwright/test';

/**
 * Part 5.3 — runs against the full stack (`docker-compose up`, or
 * `npm run dev` with the .NET API running locally). `webServer` is left
 * commented out rather than auto-starting `npm run dev`, since the
 * backend + Postgres also need to be up for any of these to pass —
 * see README "Running the E2E tests".
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['html', { open: 'never' }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3000',
    trace: 'on-first-retry',
    // Part 5.3 requirement: screenshots on failure.
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
