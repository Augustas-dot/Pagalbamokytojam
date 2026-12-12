import { defineConfig, devices } from "@playwright/test";

/**
 * Naršyklės testai prieš veikiančią programą (npm run dev arba npm start)
 * ir vietinę Supabase su bandomaisiais naudotojais (npm run seed:dev).
 * CHROMIUM_PATH leidžia naudoti iš anksto įdiegtą naršyklę.
 */
const executablePath = process.env.CHROMIUM_PATH || undefined;

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  outputDir: "test-results",
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    locale: "lt-LT",
    timezoneId: "Europe/Vilnius",
    trace: "off",
    screenshot: "only-on-failure",
    launchOptions: { executablePath },
  },
  projects: [
    { name: "workflow", testMatch: /workflow\.spec\.ts/, use: { ...devices["Desktop Chrome"], launchOptions: { executablePath } } },
    { name: "coverage", testMatch: /coverage\.spec\.ts/, use: { ...devices["Desktop Chrome"], launchOptions: { executablePath } } },
    { name: "auth", testMatch: /auth\.spec\.ts/, use: { ...devices["Desktop Chrome"], launchOptions: { executablePath } } },
    { name: "responsive", testMatch: /responsive\.spec\.ts/, use: { launchOptions: { executablePath } } },
    { name: "audit", testMatch: /audit\.spec\.ts$/, use: { ...devices["Desktop Chrome"], launchOptions: { executablePath } } },
  ],
});
