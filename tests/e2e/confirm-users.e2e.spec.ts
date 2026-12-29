import { beforeAll, expect, test } from 'vitest'
import { startCms, type Cms } from '../helpers/cms'
import { confirm, createPerson, getSignedInEmail, signIn } from '../helpers/people'

let cms: Cms

beforeAll(async () => {
  cms = await startCms({ confirmCollections: ['admins'] })
})

test('asks before every change to a user when the users collection is listed', async () => {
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

test('lets a hook of the site save the user while they sign in', async () => {
  const person = await createPerson(cms, { isTracked: true })
  expect(await getSignedInEmail(cms, await signIn(cms, person))).toBe(person.email)

  const token = await cms.payload.forgotPassword({
    collection: 'admins',
    data: { email: person.email },
    disableEmail: true,
  })
  const body = { token, password: 'second-password' }
  expect((await cms.call('/admins/reset-password', { body })).status).toBe(200)

  const { lastSignIn } = await cms.payload.findByID({ collection: 'admins', id: person.id })
  expect(lastSignIn).toBeTruthy()
})
