import { defineConfig } from '@playwright/test';

const PORT = 3100;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  workers: 1, // specs share one server and one active room/device count
  reporter: 'list',
  use: { baseURL: `http://localhost:${PORT}` },
  webServer: {
    command: 'npm start',
    port: PORT,
    // TLN_FAST runs game timers 8x faster so a whole night + vote fits in a test (server-side, test-only).
    env: { PORT: String(PORT), TLN_FAST: '8' },
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
