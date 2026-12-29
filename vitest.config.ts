import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    env: { PAYLOAD_DISABLE_DEPENDENCY_CHECKER: 'true' },
    include: ['tests/e2e/**/*.e2e.spec.ts'],
    testTimeout: 20_000,
    hookTimeout: 30_000,
  },
})
