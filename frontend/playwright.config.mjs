import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.e2e.mjs",

  fullyParallel: false,
  workers: 1,
  retries: 0,

  timeout: 90000,
  expect: {
    timeout: 10000,
  },

  reporter: [
    ["list"],
    ["html", { open: "never" }],
  ],

  use: {
    baseURL: "http://127.0.0.1:5174",
    timezoneId: "Asia/Kolkata",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },

  projects: [
    {
      name: "desktop-chromium",
      use: {
        ...devices["Desktop Chrome"],
        viewport: {
          width: 1440,
          height: 900,
        },
      },
    },
    {
      name: "mobile-chromium",
      use: {
        ...devices["Pixel 7"],
      },
    },
  ],

  webServer: [
    {
      command: "node ../backend/tests/e2e-server.mjs serve",
      port: 8001,
      reuseExistingServer: false,
      timeout: 30000,
    },
    {
      command: "npm run dev -- --host 127.0.0.1 --port 5174 --bypass-lock",
      url: "http://127.0.0.1:5174",
      env: {
        TICKETLY_API_TARGET: "http://127.0.0.1:8001",
      },
      reuseExistingServer: false,
      timeout: 30000,
    },
  ],
});
