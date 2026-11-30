import { defineConfig, devices } from '@playwright/test';

// E2E_PORT lets two checkouts run the suite at once.
const PORT = Number(process.env.E2E_PORT ?? 3100);
const ONLINE_PORT = PORT + 1;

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
    { name: 'desktop', testIgnore: /qa-|online\.spec/, use: { ...devices['Desktop Chrome'] } },
    { name: 'phone-webkit', testMatch: /qa-(?!tv).*\.spec\.ts/, use: { ...devices['iPhone 13'] } },
    { name: 'phone-chromium', testMatch: /qa-(?!tv).*\.spec\.ts/, use: { ...devices['Pixel 7'] } },
    { name: 'online', testMatch: /online\.spec\.ts/, use: { ...devices['Desktop Chrome'], baseURL: `http://localhost:${ONLINE_PORT}` } },
    { name: 'tv', testMatch: /qa-tv(-scenes)?\.spec\.ts/, use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: [
    {
      command: 'npm start',
      port: PORT,
      // TLN_FAST runs game timers 8x faster so a whole night + vote fits in a test (server-side, test-only).
      env: { PORT: String(PORT), TLN_FAST: '8', TLN_TTS: 'off' },
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      // Hosted mode (no loopback host key, one room per TV). Built by the first server's `npm start`, so just run it.
      command: 'npm run start:online',
      port: ONLINE_PORT,
      env: { PORT: String(ONLINE_PORT), TLN_MODE: 'online', PUBLIC_URL: `http://localhost:${ONLINE_PORT}` },
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
