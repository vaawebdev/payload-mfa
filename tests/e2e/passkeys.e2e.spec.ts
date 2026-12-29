import { beforeAll, expect, test } from 'vitest'
import { createAuthenticator } from '../helpers/authenticator'
import { updateAccount } from '../../src/methods/update-account'
import { startCms, type Cms } from '../helpers/cms'
import {
  addPasskey,
  answerSignIn,
  createPerson,
  moveCredentials,
  getSignedInEmail,
  signIn,
  signInWithPasskey,
  startSignIn,
  type Person,
} from '../helpers/people'

let cms: Cms

beforeAll(async () => {
  cms = await startCms()
})

const createPersonWithPasskey = async () => {
  const person = await createPerson(cms)
  const cookie = await signIn(cms, person)
  return { person, cookie, ...(await addPasskey(cms, person, cookie)) }
}

const change = ({ id }: Person, data: Record<string, unknown>) =>
  cms.payload.db.updateOne({ collection: 'admins', id, data })

test('signs in with a passkey alone, once per answer', async () => {
  const { person, device, recoveryCodes } = await createPersonWithPasskey()
  expect(recoveryCodes).toHaveLength(10)

  const { body, reply } = await signInWithPasskey(cms, device)
  expect(await getSignedInEmail(cms, reply.cookie)).toBe(person.email)
  expect((await cms.call('/mfa/passkey-login', { body })).cookie).toBeUndefined()
})

test('stops emailing codes once there is a passkey', async () => {
  const { person } = await createPersonWithPasskey()
  const { token, methods } = await startSignIn(cms, person)
  expect(methods).toEqual(['passkey', 'recovery'])

  const body = { token, method: 'email', code: '123456' }
  expect((await cms.call('/mfa/login/verify', { body })).code).toBe('method_unavailable')
})

test('refuses a passkey from another site, without verification or unknown', async () => {
  const { device } = await createPersonWithPasskey()
  const answers = [
    await signInWithPasskey(cms, device, { origin: 'https://evil.test' }),
    await signInWithPasskey(cms, device, { isVerified: false }),
    await signInWithPasskey(cms, createAuthenticator()),
  ]
  expect(answers.map(({ reply }) => reply.cookie)).toEqual([undefined, undefined, undefined])
})

test("follows the site's own login rules", async () => {
  const { person, device } = await createPersonWithPasskey()

  await change(person, { blocked: true })
  expect((await signInWithPasskey(cms, device)).reply.cookie).toBeUndefined()
  await change(person, { blocked: false })
  expect((await signInWithPasskey(cms, device)).reply.cookie).toBeDefined()
})

test('accepts each passkey answer to a second step once', async () => {
  const { person, cookie, device } = await createPersonWithPasskey()
  const signInStep = await startSignIn(cms, person)
  const confirmStep = (await cms.call('/mfa/confirm', { cookie })).data
  const answers = [
    { path: '/mfa/login/verify', step: signInStep },
    { path: '/mfa/confirm/verify', step: confirmStep },
  ]

  for (const { path, step } of answers) {
    const credential = device.answer(step.passkeyOptions!)
    const body = { token: step.token, method: 'passkey', credential }
    expect((await cms.call(path, { cookie, body })).status).toBe(200)
    expect((await cms.call(path, { cookie, body })).code).toBe('challenge_expired')
  }
})

test('signs in while wrong passwords lock the account, and keeps the lock', async () => {
  const person = await createPerson(cms)
  const { device } = await addPasskey(cms, person, await signIn(cms, person))
  const lockUntil = new Date(Date.now() + 60_000).toISOString()
  await cms.payload.db.updateOne({ collection: 'admins', id: person.id, data: { lockUntil } })

  expect((await signInWithPasskey(cms, device)).reply.cookie).toBeDefined()
  expect((await startSignIn(cms, person)).token).toBeUndefined()
})

test('falls back to an emailed code when the passkey belongs to another hostname', async () => {
  const { person } = await createPersonWithPasskey()
  await moveCredentials(cms, person)

  const { methods, passkeyOptions } = await startSignIn(cms, person)
  expect(methods).toEqual(['email', 'recovery'])
  expect(passkeyOptions).toBeNull()
  const cookie = await signIn(cms, person)
  expect(cookie).toBeDefined()
  const { status } = await addPasskey(cms, person, cookie)
  expect(status.credentials).toHaveLength(2)
  expect((await startSignIn(cms, person)).methods).toEqual(['passkey', 'recovery'])
})

test('accepts a recovery code on another hostname while the mail server is down', async () => {
  const { person, recoveryCodes } = await createPersonWithPasskey()
  await moveCredentials(cms, person)
  await updateAccount(cms.payload, {
    userKey: `admins:${person.id}`,
    data: { emailCodeSentAt: null },
  })
  cms.outage.isOn = true
  const answer = { method: 'recovery', code: recoveryCodes[0]! }
  const { cookie } = await answerSignIn(cms, person, answer)
  cms.outage.isOn = false
  expect(cookie).toBeDefined()
})
