import { defineConfig, devices } from '@playwright/test'

const PORT = 5179

// Browser tests for layout behaviour that unit tests can't see (scrolling,
// clipping). They run against a test-only page in e2e/layout-harness, so no
// backend or sign-in is needed. Run with `pnpm test:e2e`.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1366, height: 768 },
        // Uses the installed Google Chrome when PW_CHANNEL=chrome, otherwise
        // the Playwright-managed Chromium (`pnpm exec playwright install chromium`).
        channel: process.env.PW_CHANNEL || undefined,
      },
    },
  ],
  webServer: {
    command: `pnpm exec vite --config e2e/vite.config.ts --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/e2e/layout-harness/index.html`,
    reuseExistingServer: !process.env.CI,
  },
})
