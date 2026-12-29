import { defineConfig } from '@playwright/test'

const app = process.env.TEST_APP ?? 'newest'

export default defineConfig({
  testDir: 'tests/browser',
  metadata: { app },
  use: { baseURL: 'http://localhost:3999', channel: 'chrome' },
  webServer: {
    command: `pnpm --filter ${app} start`,
    url: 'http://localhost:3999/admin/login',
  },
})
