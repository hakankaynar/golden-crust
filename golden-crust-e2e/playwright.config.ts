import { defineConfig, devices } from '@playwright/test'
import { join } from 'node:path'

const host = '127.0.0.1'
const apiPort = 18080
const uiPort = 15173
const apiURL = `http://${host}:${apiPort}`
const baseURL = `http://${host}:${uiPort}`
const members = '--golden-crust.users=file:../golden-crust-e2e/fixtures/members.properties'
const apiJar = process.env.E2E_API_JAR
const artifacts = process.env.E2E_ARTIFACTS ?? '.'

export default defineConfig({
  testDir: './tests',
  forbidOnly: !!process.env.CI,
  outputDir: join(artifacts, 'test-results'),
  reporter: [['list'], ['html', { open: 'never', outputFolder: join(artifacts, 'playwright-report') }]],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: [
    {
      cwd: '../golden-crust-api',
      command: apiJar
        ? `java -jar "${apiJar}" ${members}`
        : `mvn -B -ntp spring-boot:run -Dspring-boot.run.arguments=${members}`,
      env: { SERVER_PORT: String(apiPort) },
      // The protected session endpoint returns 401 once Spring Security is ready.
      url: `${apiURL}/api/session`,
      timeout: 180_000,
      reuseExistingServer: false,
    },
    {
      cwd: '../golden-crust-ui',
      command: `npm run dev -- --host ${host} --port ${uiPort} --strictPort`,
      env: { GOLDEN_CRUST_API_URL: apiURL },
      url: baseURL,
      reuseExistingServer: false,
    },
  ],
})
