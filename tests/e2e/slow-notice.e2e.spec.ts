import { after } from 'next/server.js'
import { beforeAll, expect, test, vi } from 'vitest'
import { NOTICE_WAIT_MS } from '../../src/constants'
import { startCms, type Cms } from '../helpers/cms'
import { addPasskey, createPerson, signIn } from '../helpers/people'

vi.mock('next/server.js', () => ({ after: vi.fn() }))

let cms: Cms

beforeAll(async () => {
  cms = await startCms({ generateNoticeEmail: () => new Promise(() => {}) })
})

test('saves a new email address while the mail server hangs', async () => {
  const { id } = await createPerson(cms)
  const email = 'changed@example.test'
  vi.mocked(after).mockClear()
  const startedAt = performance.now()
  await cms.payload.update({ collection: 'admins', id, data: { email } })
  expect(performance.now() - startedAt).toBeLessThan(NOTICE_WAIT_MS / 2)
  expect((await cms.payload.findByID({ collection: 'admins', id })).email).toBe(email)
  expect(after).toHaveBeenCalledExactlyOnceWith(expect.any(Promise))
})

test('shows new recovery codes while the mail server hangs', async () => {
  const person = await createPerson(cms)
  const { recoveryCodes } = await addPasskey(cms, person, await signIn(cms, person))
  expect(recoveryCodes).toHaveLength(10)
})

test('waits for the mail server only briefly outside a Next request', async () => {
  const { id } = await createPerson(cms)
  vi.mocked(after).mockImplementationOnce(() => {
    throw new Error('outside a request scope')
  })
  const startedAt = performance.now()
  const data = { email: 'script@example.test' }
  await cms.payload.update({ collection: 'admins', id, data })
  expect(performance.now() - startedAt).toBeGreaterThan(NOTICE_WAIT_MS / 2)
})
