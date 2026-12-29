import { beforeAll, expect, test } from 'vitest'
import { startCms, type Cms } from '../helpers/cms'
import { createPerson, getSignedInEmail } from '../helpers/people'

let cms: Cms

beforeAll(async () => {
  cms = await startCms({ disabled: true })
})

test('leaves the built-in login and user changes alone', async () => {
  const { id, email, password } = await createPerson(cms)
  const { cookie } = await cms.call('/admins/login', { body: { email, password } })
  expect(await getSignedInEmail(cms, cookie)).toBe(email)

  const body = { password: 'second-password' }
  expect((await cms.call(`/admins/${id}`, { method: 'PATCH', cookie, body })).status).toBe(200)
  expect((await cms.call('/mfa/login', { body: { email, password } })).status).toBe(404)
})
