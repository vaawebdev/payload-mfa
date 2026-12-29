import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'

test.runIf(process.env.EXPECTED_PAYLOAD)('runs with the Payload of its app', async () => {
  const entry = fileURLToPath(import.meta.resolve('payload'))
  const manifest = await readFile(entry.replace(/dist\/index\.js$/, 'package.json'), 'utf8')
  expect(JSON.parse(manifest).version).toBe(process.env.EXPECTED_PAYLOAD)
})
