import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  use: {
    baseURL: "http://localhost:3210",
    channel: "chrome",
    viewport: { width: 360, height: 740 },
    hasTouch: true,
    isMobile: true,
    // A pretend microphone that beeps, allowed without asking
    launchOptions: { args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] },
  },
  webServer: { command: "npm run build && npm start -- -p 3210", port: 3210, reuseExistingServer: !process.env.CI, timeout: 120_000, env: { SARVAM_API_KEY: "", KADAM_TEST_DB: "memory://", DATABASE_URL: "" } },
});
