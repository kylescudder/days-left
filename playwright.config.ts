import { defineConfig } from '@playwright/test'

// `bun run test:e2e` (tests/support/run.ts) picks a free port. PLAYWRIGHT_BASE_URL
// points the suite at a server started elsewhere, such as the production image
// (scripts/e2e-image.sh).
const externalBaseURL = process.env.PLAYWRIGHT_BASE_URL
const port = Number(process.env.E2E_PORT || 44321)
const baseURL = externalBaseURL || `http://127.0.0.1:${port}`
// Opt-in PR evidence: also keep each test's video. Normal runs keep the default
// recording behaviour.
const evidence = process.env.E2E_EVIDENCE === '1'

export default defineConfig({
  testDir: './tests',
  forbidOnly: !!process.env.CI,
  retries: 0,
  outputDir: process.env.E2E_OUTPUT_DIR || 'test-results',
  reporter: [
    ['list'],
    [
      'html',
      {
        open: 'never',
        outputFolder: process.env.E2E_REPORT_DIR || 'playwright-report'
      }
    ],
    // Maps attachments to tests for PR evidence and feeds tests/support/verify-results.ts.
    [
      'json',
      { outputFile: process.env.E2E_RESULTS_FILE || 'test-results/report.json' }
    ]
  ],
  use: {
    baseURL,
    screenshot: 'on',
    trace: 'retain-on-failure',
    ...(evidence ? { video: 'on' } : {})
  },
  webServer: externalBaseURL
    ? undefined
    : {
        // Serve the production build: the dev server injects Astro's toolbar, whose
        // shadow-DOM headers would be measured as part of the page composition.
        command: `bunx --no-install astro build && bunx --no-install astro preview --ignore-lock --host 127.0.0.1 --port ${port}`,
        url: baseURL,
        reuseExistingServer: false,
        timeout: 120_000
      }
})
