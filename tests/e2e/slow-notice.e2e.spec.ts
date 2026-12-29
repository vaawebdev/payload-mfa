import { beforeAll, expect, test } from 'vitest'
import { startCms, type Cms } from '../helpers/cms'
import { addPasskey, createPerson, signIn } from '../helpers/people'

let cms: Cms

beforeAll(async () => {
  cms = await startCms({ generateNoticeEmail: () => new Promise(() => {}) })
})

test('saves a new email address while the mail server hangs', async () => {
  const { id } = await createPerson(cms)
  const email = 'changed@example.test'
  await cms.payload.update({ collection: 'admins', id, data: { email } })
  expect((await cms.payload.findByID({ collection: 'admins', id })).email).toBe(email)
})

test('shows new recovery codes while the mail server hangs', async () => {
  const person = await createPerson(cms)
  const { recoveryCodes } = await addPasskey(cms, person, await signIn(cms, person))
  expect(recoveryCodes).toHaveLength(10)
})
