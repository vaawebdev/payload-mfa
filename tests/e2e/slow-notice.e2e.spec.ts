import { after } from 'next/server.js'
import { beforeAll, expect, test, vi } from 'vitest'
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
  await cms.payload.update({ collection: 'admins', id, data: { email } })
  expect((await cms.payload.findByID({ collection: 'admins', id })).email).toBe(email)
  expect(after).toHaveBeenCalledExactlyOnceWith(expect.any(Promise))
})

test('shows new recovery codes while the mail server hangs', async () => {
  const person = await createPerson(cms)
  const { recoveryCodes } = await addPasskey(cms, person, await signIn(cms, person))
  expect(recoveryCodes).toHaveLength(10)
})
