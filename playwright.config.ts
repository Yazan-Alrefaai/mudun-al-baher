import { defineConfig, devices } from "@playwright/test";

/**
 * Tests run against the exported static site (./out) rather than `next dev`,
 * because the console/network audit has to be clean on the real artifact.
 * Run `npm run build` first — the webServer below only serves what is there.
 */
const PORT = 4173;

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  // Full-page shots of a 10,000px document plus per-section crops are slow;
  // the default 30s (and even 90s) trips on the mobile matrix.
  timeout: 240_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    // WebGL needs a real GPU path; headless chromium uses SwiftShader.
    launchOptions: { args: ["--use-gl=angle", "--enable-unsafe-swiftshader"] },
  },
  // `channel: "chromium"` picks the full browser rather than the headless shell,
  // which is what actually gives us a WebGL context under SwiftShader.
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], channel: "chromium" } }],
  webServer: {
    command: `node scripts/static-server.mjs --dir out --port ${PORT}`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
