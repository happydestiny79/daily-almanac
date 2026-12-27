const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './test/e2e',
  timeout: 30_000,
  fullyParallel: false,
  use: {
    baseURL: 'http://127.0.0.1:8094',
  },
  webServer: {
    command: 'python3 -m http.server 8094',
    url: 'http://127.0.0.1:8094/',
    reuseExistingServer: false,
    timeout: 10_000,
  },
  projects: [
    { name: 'mobile', use: { ...devices['iPhone 13'], browserName: 'chromium' } },
  ],
});
