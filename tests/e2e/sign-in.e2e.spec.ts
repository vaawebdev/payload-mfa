import { randomUUID } from 'node:crypto'
import { beforeAll, expect, test, vi } from 'vitest'
import { MFA_ACCOUNTS } from '../../src/constants'
import { startCms, type Cms } from '../helpers/cms'
import {
  answerSignIn,
  createPerson,
  getEmailedCode,
  getSignedInEmail,
  signIn,
  startSignIn,
} from '../helpers/people'

let cms: Cms

beforeAll(async () => {
  cms = await startCms()
})

test('does not sign in the very first user without the second step', async () => {
  const body = { email: 'first@example.test', password: 'first-password' }
  const { cookie, data } = await cms.call('/admins/first-register/', { body })

  expect(data.user?.email).toBe(body.email)
  expect(await getSignedInEmail(cms, cookie)).toBeUndefined()
})

test('signs in with a password and an emailed code, once', async () => {
  const person = await createPerson(cms)
  const { token, methods } = await startSignIn(cms, person)
  expect(methods).toEqual(['email'])

  const body = { token, method: 'email', code: getEmailedCode(cms, person.email) }
  const { cookie } = await cms.call('/mfa/login/verify', { body })
  expect(await getSignedInEmail(cms, cookie)).toBe(person.email)

  const repeated = await cms.call('/mfa/login/verify', { body })
  expect(repeated.status).toBe(400)
  expect(repeated.cookie).toBeUndefined()
})

test('refuses a wrong password and a wrong code', async () => {
  const person = await createPerson(cms)
  const body = { email: person.email, password: 'wrong' }
  expect((await cms.call('/mfa/login', { body })).status).toBe(401)

  const wrong = await answerSignIn(cms, person, { method: 'email', code: 'wrong1' })
  expect(wrong.cookie).toBeUndefined()
})

test('gives no session through the built-in login', async () => {
  const { id, email, password } = await createPerson(cms)
  const { status, cookie, data } = await cms.call('/admins/login', { body: { email, password } })

  expect(status).toBe(403)
  expect(cookie).toBeUndefined()
  expect(data.token).toBeUndefined()
  const user = await cms.payload.db.findOne<{ id: number; sessions?: unknown[] }>({
    collection: 'admins',
    where: { id: { equals: id } },
  })
  expect(user?.sessions ?? []).toEqual([])
})

test('ends old sessions and does not sign in after a password reset', async () => {
  const person = await createPerson(cms)
  const oldCookie = await signIn(cms, person)
  const token = await cms.payload.forgotPassword({
    collection: 'admins',
    data: { email: person.email },
    disableEmail: true,
  })

  const body = { token, password: 'second-password' }
  const { status, cookie } = await cms.call('/admins/reset-password', { body })
  expect(status).toBe(200)
  expect(await getSignedInEmail(cms, cookie)).toBeUndefined()
  expect(await getSignedInEmail(cms, oldCookie)).toBeUndefined()

  const newCookie = await signIn(cms, { ...person, password: body.password })
  expect(await getSignedInEmail(cms, newCookie)).toBe(person.email)
})

test('ends a sign-in in progress after a password reset', async () => {
  const person = await createPerson(cms)
  const { token } = await startSignIn(cms, person)
  const code = getEmailedCode(cms, person.email)
  const resetToken = await cms.payload.forgotPassword({
    collection: 'admins',
    data: { email: person.email },
    disableEmail: true,
  })
  const body = { token: resetToken, password: 'second-password' }
  expect((await cms.call('/admins/reset-password', { body })).status).toBe(200)

  const late = await cms.call('/mfa/login/verify', { body: { token, method: 'email', code } })
  expect(late.cookie).toBeUndefined()
})

test('keeps an emailed code working for ten minutes', async () => {
  const person = await createPerson(cms)
  const { token } = await startSignIn(cms, person)
  const code = getEmailedCode(cms, person.email)
  const signInAfter = async (minutes: number) => {
    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + minutes * 60_000 })
    const reply = await cms.call('/mfa/login/verify', { body: { token, method: 'email', code } })
    vi.useRealTimers()
    return reply
  }

  expect((await signInAfter(11)).code).toBe('challenge_expired')
  expect((await signInAfter(9)).cookie).toBeDefined()
})

test('says when the email could not be sent', async () => {
  const { email, password } = await createPerson(cms)
  cms.outage.isOn = true
  const reply = await cms.call('/mfa/login', { body: { email, password } })
  cms.outage.isOn = false

  expect(reply.status).toBe(503)
  expect(reply.data.message).toContain('could not send the email')
  expect((await cms.call('/mfa/login', { body: { email, password } })).status).toBe(200)
})

test('treats a login after a failed password reset in the same request like any other', async () => {
  const { email, password } = await createPerson(cms)
  const context = {}
  const reset = cms.payload.resetPassword({
    collection: 'admins',
    data: { token: 'wrong', password: 'second-password' },
    overrideAccess: true,
    context,
  })
  await expect(reset).rejects.toThrow()
  const login = cms.payload.login({ collection: 'admins', data: { email, password }, context })
  await expect(login).rejects.toThrow('second step')
})

test('keeps what a hook of the site saves on the user before the sign-in', async () => {
  const person = await createPerson(cms, { isTracked: true })
  const cookie = await signIn(cms, person)
  expect(await getSignedInEmail(cms, cookie)).toBe(person.email)

  const { signInCount } = await cms.payload.findByID({ collection: 'admins', id: person.id })
  expect(signInCount).toBe(1)
})

test('runs the sign-in hooks of the site once, after the second step', async () => {
  const person = await createPerson(cms)
  const { token } = await startSignIn(cms, person)
  const getRuns = () => cms.hookRuns.filter((run) => run.includes(person.email))
  expect(getRuns()).toEqual([])

  const body = { token, method: 'email', code: getEmailedCode(cms, person.email) }
  expect((await cms.call('/mfa/login/verify', { body })).status).toBe(200)
  expect(getRuns()).toEqual([`before ${person.email}`, `after ${person.email} kept`])
})

test('leaves the sign-in of other collections alone', async () => {
  const body = { email: 'customer@example.test', password: 'first-password' }
  await cms.payload.create({ collection: 'customers', data: body })
  const { status, cookie } = await cms.call('/customers/login', { body })
  expect(status).toBe(200)
  expect(cookie).toBeDefined()
  expect((await cms.call('/mfa/login', { body })).cookie).toBeUndefined()
  expect((await cms.call('/mfa/confirm', { cookie })).status).toBe(401)
})

test('keeps the lists of a user when they reset their password', async () => {
  const person = await createPerson(cms, { links: [{ url: 'https://example.test' }] })
  const token = await cms.payload.forgotPassword({
    collection: 'admins',
    data: { email: person.email },
    disableEmail: true,
  })
  const body = { token, password: 'second-password' }
  expect((await cms.call('/admins/reset-password', { body })).status).toBe(200)

  const user = await cms.payload.findByID({ collection: 'admins', id: person.id })
  expect(user).toMatchObject({ links: [{ url: 'https://example.test' }] })
})

test('asks for a second step when a sign-in hook of the site signs in again', async () => {
  const person = await createPerson(cms)
  const { afterLogin } = cms.payload.collections.admins.config.hooks
  const { email, password } = person
  let isNested = false
  let nested: unknown
  afterLogin.unshift(async ({ req }) => {
    if (isNested) return
    isNested = true
    nested = await req.payload
      .login({ collection: 'admins', data: { email, password }, req })
      .catch((error: Error) => error.name)
  })
  await signIn(cms, person)
  afterLogin.shift()
  expect(nested).toBe('SecondStepRequired')
})

test('counts no wrong code when the site refuses a right one', async () => {
  const person = await createPerson(cms, { blocked: true })
  const { token } = await startSignIn(cms, person)
  const body = { token, method: 'email', code: getEmailedCode(cms, person.email) }
  const reply = await cms.call('/mfa/login/verify', { body })
  expect(reply.cookie).toBeUndefined()

  const account = await cms.payload.db.findOne<{ id: number; failures: number }>({
    collection: MFA_ACCOUNTS,
    where: { userKey: { equals: `admins:${person.id}` } },
  })
  expect(account!.failures).toBe(0)
})

test('lets a sign-in hook of the site change a sign-in detail', async () => {
  const person = await createPerson(cms)
  const { afterLogin } = cms.payload.collections.admins.config.hooks
  afterLogin.unshift(async ({ req, user }) => {
    const data = { enableAPIKey: true, apiKey: randomUUID() }
    await req.payload.update({ collection: 'admins', id: user.id, data, req })
  })
  const cookie = await signIn(cms, person)
  afterLogin.shift()
  expect(await getSignedInEmail(cms, cookie)).toBe(person.email)
})
