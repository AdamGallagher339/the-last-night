import { defineConfig, devices } from '@playwright/test';

const PORT = 3100;

/**
 * Projects:
 *  - desktop: Chromium, the original specs (lobby, TV, admin, phone flows on an iPhone-sized viewport).
 *  - phone-webkit / phone-chromium: the QA matrix (`qa-*.spec.ts`) on iPhone 13 (WebKit) and Pixel 7 (Chromium) descriptors.
 *  - tv: screenshots of the host screen at 1280x720, 1920x1080 and 3840x2160.
 */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  workers: 1, // specs share one server and one active room/device count
  reporter: 'list',
  use: { baseURL: `http://localhost:${PORT}` },
  projects: [
    { name: 'desktop', testIgnore: /qa-/, use: { ...devices['Desktop Chrome'] } },
    { name: 'phone-webkit', testMatch: /qa-(?!tv).*\.spec\.ts/, use: { ...devices['iPhone 13'] } },
    { name: 'phone-chromium', testMatch: /qa-(?!tv).*\.spec\.ts/, use: { ...devices['Pixel 7'] } },
    { name: 'tv', testMatch: /qa-tv\.spec\.ts/, use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command: 'npm start',
    port: PORT,
    // TLN_FAST runs game timers 8x faster so a whole night + vote fits in a test (server-side, test-only).
    env: { PORT: String(PORT), TLN_FAST: '8', TLN_TTS: 'off' },
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
