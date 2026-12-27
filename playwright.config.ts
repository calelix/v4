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
    command: "pnpm build && pnpm start --hostname 127.0.0.1 --port 3100",
    env: {
      E2E_FIXTURES: "1",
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
