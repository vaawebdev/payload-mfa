import { expect, test } from 'vitest'
import { startCms } from '../helpers/cms'
import { createPerson } from '../helpers/people'

test('saves a new email address while the mail server hangs', async () => {
  const cms = await startCms({ generateNoticeEmail: () => new Promise(() => {}) })
  const { id } = await createPerson(cms)
  const email = 'changed@example.test'
  await cms.payload.update({ collection: 'admins', id, data: { email } })
  expect((await cms.payload.findByID({ collection: 'admins', id })).email).toBe(email)
})
