import { afterEach, beforeAll, expect, test, vi } from 'vitest'
import { startCms, type Cms } from '../helpers/cms'
import {
  addPasskey,
  confirm,
  createPerson,
  getSignedInEmail,
  moveCredentials,
  runAfterPasswordCheck,
  startSignIn,
} from '../helpers/people'

let cms: Cms

beforeAll(async () => {
  cms = await startCms({ required: false })
})

afterEach(() => {
  vi.restoreAllMocks()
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

test('refuses only a password when a method is added during the sign-in', async () => {
  const person = await createPerson(cms)
  const cookie = await signInWithPassword(person.email, person.password)
  runAfterPasswordCheck(cms, () => addPasskey(cms, person, cookie!))
  expect(await signInWithPassword(person.email, person.password)).toBeUndefined()
})

test('refuses a sign-in when wrong passwords lock the account meanwhile', async () => {
  const { id, email, password } = await createPerson(cms)
  const lockUntil = new Date(Date.now() + 60_000).toISOString()
  runAfterPasswordCheck(cms, () =>
    cms.payload.db.updateOne({ collection: 'admins', id, data: { lockUntil } }),
  )
  expect(await signInWithPassword(email, password)).toBeUndefined()
  const user = await cms.payload.db.findOne<{ id: number; lockUntil: string }>({
    collection: 'admins',
    where: { id: { equals: id } },
  })
  expect(new Date(user!.lockUntil).toISOString()).toBe(lockUntil)
})

test('never signs in with only a password when the passkey belongs to another hostname', async () => {
  const person = await createPerson(cms)
  const cookie = await signInWithPassword(person.email, person.password)
  await addPasskey(cms, person, cookie!)
  await moveCredentials(cms, person)
  expect(await signInWithPassword(person.email, person.password)).toBeUndefined()
  expect((await startSignIn(cms, person)).methods).toEqual(['email', 'recovery'])
})
