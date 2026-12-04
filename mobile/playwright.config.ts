import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  workers: 1,
  timeout: 60_000,
  use: {
    baseURL: 'http://localhost:8098',
    trace: 'off',
    video: 'off',
    screenshot: 'off',
  },
  webServer: {
    command: 'npx expo start --web --port 8098',
    url: 'http://localhost:8098',
    reuseExistingServer: true,
    timeout: 180_000,
  },
});
