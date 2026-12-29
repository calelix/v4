import {
  defineConfig,
  devices,
} from "@playwright/test"

const baseURL = "http://127.0.0.1:3100"

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.e2e.ts",
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI
    ? [
        ["line"],
        [
          "html",
          {
            open: "never",
          },
        ],
      ]
    : "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL,
    trace: process.env.CI ? "on-first-retry" : "off",
  },
  webServer: {
    command:
      "pnpm build && node --import ./e2e/fixtures/moments-worker.ts --import ./e2e/fixtures/diary-worker.ts ./node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3100",
    env: {
      E2E_FIXTURES: "1",
      DIARY_API_URL: "https://diary.test",
      MOMENTS_API_URL: "https://moments.test",
      MOMENTS_API_TOKEN: "",
      NEXT_DIST_DIR: ".next-e2e",
    },
    url: baseURL,
    timeout: 180_000,
    reuseExistingServer: false,
    stdout: "pipe",
    gracefulShutdown: {
      signal: "SIGTERM",
      timeout: 10_000,
    },
  },
})
