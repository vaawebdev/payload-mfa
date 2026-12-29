import { expect, test } from 'vitest'
import { startCms } from '../helpers/cms'
import { confirm, createPerson, signIn } from '../helpers/people'

test('asks before every change to a user when the users collection is listed', async () => {
  const cms = await startCms({ confirmCollections: ['admins'] })
  const person = await createPerson(cms)
  const other = await createPerson(cms)
  const cookie = await signIn(cms, person)
  cms.confirmationCookies.delete(cookie)
  const block = () =>
    cms.call(`/admins/${other.id}`, { method: 'PATCH', cookie, body: { blocked: true } })

  expect((await block()).code).toBe('confirm_required')
  await confirm(cms, person, cookie)
  expect((await block()).status).toBe(200)
})
