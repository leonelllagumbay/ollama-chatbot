const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  timeout: 10_000,
  retries: 0,
  reporter: 'list',

  use: {
    baseURL: 'http://localhost:9090',
    headless: true,
    screenshot: 'only-on-failure',
  },

  projects: [
    {
      name: 'chrome',
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chrome',
      },
    },
  ],

  // Auto-starts the server if not already running
  webServer: {
    command: 'python -m http.server 9090',
    url: 'http://localhost:9090',
    reuseExistingServer: true,
    timeout: 5_000,
  },
});
