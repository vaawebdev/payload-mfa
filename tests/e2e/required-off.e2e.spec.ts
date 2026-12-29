import { beforeAll, expect, test } from 'vitest'
import { startCms, type Cms } from '../helpers/cms'
import { addPasskey, confirm, createPerson, getSignedInEmail } from '../helpers/people'

let cms: Cms

beforeAll(async () => {
  cms = await startCms({ required: false })
})

const signInWithPassword = async (email: string, password: string) =>
  (await cms.call('/mfa/login', { body: { email, password } })).cookie

test('needs a second step only while the person has a method', async () => {
  const person = await createPerson(cms)
  const { email, password } = person
  const cookie = await signInWithPassword(email, password)
  expect(await getSignedInEmail(cms, cookie)).toBe(email)

  const { device, status } = await addPasskey(cms, person, cookie!)
  expect(await signInWithPassword(email, password)).toBeUndefined()

  await confirm(cms, person, cookie!, device)
  const route = `/mfa/credentials/${status.credentials[0]!.id}`
  expect((await cms.call(route, { method: 'DELETE', cookie })).status).toBe(200)
  expect(await signInWithPassword(email, password)).toBeDefined()
})

test('still asks to confirm changes', async () => {
  const { email, password } = await createPerson(cms)
  const cookie = await signInWithPassword(email, password)
  expect((await cms.call('/mfa/totp/setup', { cookie })).code).toBe('confirm_required')
})

test('does not carry a confirmation over to a sign-in with only a password', async () => {
  const person = await createPerson(cms)
  const cookie = await signInWithPassword(person.email, person.password)
  await confirm(cms, person, cookie!)
  expect((await cms.call('/mfa/totp/setup', { cookie })).status).toBe(200)

  const newCookie = await signInWithPassword(person.email, person.password)
  cms.confirmationCookies.set(newCookie!, cms.confirmationCookies.get(cookie!)!)
  const reply = await cms.call('/mfa/totp/setup', { cookie: newCookie })
  expect(reply.code).toBe('confirm_required')
})

test('still refuses the built-in login', async () => {
  const { email, password } = await createPerson(cms)
  expect((await cms.call('/admins/login', { body: { email, password } })).cookie).toBeUndefined()
})
