import { randomUUID } from 'node:crypto'
import { TOTP } from 'otpauth'
import { createLocalReq, type TypedUser } from 'payload'
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest'
import { createAuthenticator } from '../helpers/authenticator'
import { ORIGIN, startCms, type Cms } from '../helpers/cms'
import {
  addPasskey,
  confirm,
  createPerson,
  getEmailedCode,
  signIn,
  signInWithPasskey,
  startSignIn,
  type Person,
} from '../helpers/people'

let cms: Cms
let person: Person
let other: Person
let cookie: string

beforeAll(async () => {
  cms = await startCms({ canResetUser: ({ req }) => Boolean(req.user) })
})

beforeEach(async () => {
  person = await createPerson(cms)
  other = await createPerson(cms)
  cookie = await signIn(cms, person)
  cms.confirmationCookies.delete(cookie)
})

afterEach(() => {
  vi.useRealTimers()
})

const goForward = (minutes: number) =>
  vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + minutes * 60_000 })

type RequestOptions = {
  cookie?: string
  headers?: Record<string, string>
}

const addUser = (options: RequestOptions = { cookie }) =>
  cms.call('/admins', {
    ...options,
    body: { email: `${randomUUID()}@example.test`, password: 'first-password' },
  })

const change = (
  id: number | string,
  body: Record<string, unknown>,
  options: RequestOptions = { cookie },
) => cms.call(`/admins/${id}`, { method: 'PATCH', ...options, body })

const addKey = (options: RequestOptions = { cookie }) =>
  cms.call('/keys', { ...options, body: { enableAPIKey: true, apiKey: randomUUID() } })

const PROTECTED: [string, () => ReturnType<Cms['call']>][] = [
  [
    'adding a passkey',
    () => cms.call('/mfa/credentials/options', { cookie, body: { kind: 'passkey' } }),
  ],
  ['adding an authenticator app', () => cms.call('/mfa/totp/setup', { cookie })],
  ['removing an authenticator app', () => cms.call('/mfa/totp', { method: 'DELETE', cookie })],
  ['removing a passkey', () => cms.call('/mfa/credentials/1', { method: 'DELETE', cookie })],
  ['resetting another user', () => cms.call(`/mfa/users/${other.id}/reset`, { cookie })],
  ['changing an email', () => change(person.id, { email: 'evil@example.test' })],
  ['changing a password', () => change(person.id, { password: 'evil-password' })],
  ["changing another user's password", () => change(other.id, { password: 'evil-password' })],
  ['creating a user', () => addUser()],
  ['deleting a user', () => cms.call(`/admins/${other.id}`, { method: 'DELETE', cookie })],
  [
    'deleting several users',
    () => cms.call(`/admins?where[id][in]=${other.id}`, { method: 'DELETE', cookie }),
  ],
  ['adding an API key to a user', () => change(other.id, { enableAPIKey: true, apiKey: 'evil' })],
  ['removing the API key of a user', () => change(other.id, { apiKey: null })],
  ['marking a user as not verified', () => change(other.id, { _verified: false })],
  ['creating a key', () => addKey()],
]

test.each(PROTECTED)('asks to confirm: %s', async (_, request) => {
  const { status, code } = await request()
  expect(status).toBe(403)
  expect(code).toBe('confirm_required')
})

test('does not ask when nothing about signing in changes', async () => {
  expect((await change(person.id, { email: person.email, blocked: false })).status).toBe(200)
})

test('does not ask right after signing in with a second step', async () => {
  const fresh = await signIn(cms, person)
  const options = { cookie: fresh, body: { kind: 'passkey' } }
  expect((await cms.call('/mfa/credentials/options', options)).status).toBe(200)

  const { device } = await addPasskey(cms, person, cookie)
  const { reply } = await signInWithPasskey(cms, device)
  expect((await addUser({ cookie: reply.cookie! })).status).toBe(201)
})

test('asks again after ten minutes, also when it was used in between', async () => {
  const isConfirmed = async () =>
    (await cms.call('/mfa/confirm/status', { cookie })).data.isConfirmed
  expect(await isConfirmed()).toBe(false)
  await confirm(cms, person, cookie)
  expect(await isConfirmed()).toBe(true)
  expect((await addUser()).status).toBe(201)

  goForward(9.5)
  expect((await addUser()).status).toBe(201)
  expect(await isConfirmed()).toBe(false)

  goForward(1)
  expect((await addUser()).code).toBe('confirm_required')
})

test('asks again after another admin changes the email', async () => {
  const otherCookie = await signIn(cms, other)
  await confirm(cms, person, cookie)
  expect((await change(other.id, { email: `new-${other.email}` })).status).toBe(200)

  expect((await addUser({ cookie: otherCookie })).code).toBe('confirm_required')
  expect((await addUser()).status).toBe(201)
})

test('does not ask again after changing your own password', async () => {
  await confirm(cms, person, cookie)
  expect((await change(person.id, { password: 'second-password' })).status).toBe(200)
  expect((await addUser()).status).toBe(201)
})

test('counts only the latest confirmation', async () => {
  await confirm(cms, person, cookie)
  await signIn(cms, person)
  expect((await addUser()).code).toBe('confirm_required')
})

test('does not extend the setup of a method with a new emailed code', async () => {
  await confirm(cms, person, cookie)
  const { data } = await cms.call('/mfa/totp/setup', { cookie })
  goForward(2)
  const { code } = await cms.call('/mfa/email-code', { body: { token: data.token } })
  expect(code).toBe('method_unavailable')
})

test('keeps at most ten passkeys, also when many are prepared first', async () => {
  await confirm(cms, person, cookie)
  const prepared = []
  for (let count = 0; count < 12; count += 1) {
    const body = { kind: 'passkey' }
    prepared.push((await cms.call('/mfa/credentials/options', { cookie, body })).data)
  }
  const statuses = []
  for (const { token, registrationOptions } of prepared) {
    const credential = createAuthenticator().create(registrationOptions!)
    const added = await cms.call('/mfa/credentials', { cookie, body: { token, credential } })
    statuses.push(added.status)
  }
  expect(statuses.filter((status) => status === 200)).toHaveLength(10)
})

test('counts only for the session that confirmed', async () => {
  const secondCookie = await signIn(cms, person)
  await confirm(cms, person, secondCookie)
  cms.confirmationCookies.set(cookie, cms.confirmationCookies.get(secondCookie)!)

  expect((await addUser({ cookie })).code).toBe('confirm_required')
  expect((await addUser({ cookie: secondCookie })).status).toBe(201)
})

test('refuses to change several users at once', async () => {
  await confirm(cms, person, cookie)
  const { status } = await cms.call(`/admins?where[id][in]=${other.id}`, {
    method: 'PATCH',
    cookie,
    body: { blocked: true },
  })
  expect(status).toBe(403)
})

test('deletes several users with one confirmation', async () => {
  const third = await createPerson(cms)
  await confirm(cms, person, cookie)
  const { data } = await cms.call(`/admins?where[id][in]=${other.id},${third.id}`, {
    method: 'DELETE',
    cookie,
  })
  expect(data.docs).toHaveLength(2)
})

test('needs the passkey, not an emailed code, once there is one', async () => {
  const { device } = await addPasskey(cms, person, cookie)
  const { data } = await cms.call('/mfa/confirm', { cookie })
  expect(data.methods).not.toContain('email')

  await confirm(cms, person, cookie, device)
  expect((await addUser()).status).toBe(201)
})

test('tells the old address about a new email', async () => {
  await confirm(cms, person, cookie)
  expect((await change(person.id, { email: `new-${person.email}` })).status).toBe(200)
  expect(cms.mails.findLast(({ to }) => to === person.email)?.subject).toBe('notice')
})

test('refuses API keys and other sites', async () => {
  const apiKey = randomUUID()
  await createPerson(cms, { enableAPIKey: true, apiKey })
  const headers = { authorization: `admins API-Key ${apiKey}` }
  expect((await addUser({ headers })).status).toBe(401)
  expect((await cms.call('/mfa/totp/setup', { headers })).status).toBe(401)

  await confirm(cms, person, cookie)
  const foreign = await cms.call('/mfa/totp/setup', {
    cookie,
    headers: { origin: 'https://evil.test' },
  })
  expect(foreign.status).toBe(403)
  const requests = [
    addUser,
    addKey,
    (options: RequestOptions) => change(other.id, { password: 'x' }, options),
  ]
  for (const request of requests) {
    const reply = await request({ cookie, headers: { origin: 'https://evil.test' } })
    expect(reply.code).toBe('bad_request')
  }
  expect((await addUser({ cookie, headers: { origin: ORIGIN } })).status).toBe(201)
})

test('asks before changes to a protected collection', async () => {
  await confirm(cms, person, cookie)
  const { status, data } = await addKey()
  expect(status).toBe(201)

  const key = `/keys/${data.doc!.id}`
  cms.confirmationCookies.delete(cookie)
  const update = { method: 'PATCH', cookie, body: { enableAPIKey: false } }
  expect((await cms.call(key, update)).code).toBe('confirm_required')
  expect((await cms.call(key, { method: 'DELETE', cookie })).code).toBe('confirm_required')
})

test('asks only when the API key of a user changes', async () => {
  const apiKey = randomUUID()
  const owner = await createPerson(cms, { enableAPIKey: true, apiKey })
  const same = await change(owner.id, { enableAPIKey: true, blocked: true })
  expect(same.status).toBe(200)
  expect((await change(owner.id, { apiKey: randomUUID() })).code).toBe('confirm_required')
  expect((await change(owner.id, { enableAPIKey: false })).code).toBe('confirm_required')
})

test('finishes an authenticator app only with the token from its setup, in five tries', async () => {
  await confirm(cms, person, cookie)
  const { data } = await cms.call('/mfa/totp/setup', { cookie })
  const enable = (token: string, code: string) =>
    cms.call('/mfa/totp', { cookie, body: { token, code } })
  const code = new TOTP({ secret: data.secret }).generate()

  expect((await enable('guessed', code)).code).toBe('challenge_expired')
  for (let attempt = 0; attempt < 5; attempt += 1) {
    expect((await enable(data.token!, 'wrong1')).code).toBe('invalid_code')
  }
  expect((await enable(data.token!, code)).code).toBe('challenge_expired')
})

test.each(['email', 'password'])(
  'ends a sign-in in progress when the %s changes',
  async (field) => {
    const { token } = await startSignIn(cms, other)
    const code = getEmailedCode(cms, other.email)
    await confirm(cms, person, cookie)
    expect((await change(other.id, { [field]: `new-${other.email}` })).status).toBe(200)

    const late = await cms.call('/mfa/login/verify', { body: { token, method: 'email', code } })
    expect(late.cookie).toBeUndefined()
  },
)

test('counts only in the browser that confirmed', async () => {
  await confirm(cms, person, cookie)
  const stolen = `${cookie}; other=1`
  expect((await addUser({ cookie: stolen })).code).toBe('confirm_required')
  expect((await addUser()).status).toBe(201)
})

test('does not send a false notice about a new email', async () => {
  const count = () => cms.mails.filter(({ to }) => to === other.email).length
  const before = count()
  const { status } = await cms.call(`/admins/${other.id}?select[blocked]=true`, {
    method: 'PATCH',
    cookie,
    body: { blocked: false },
  })
  expect(status).toBe(200)
  expect(count()).toBe(before)
})

test('stops older password reset links when the password changes', async () => {
  const token = await cms.payload.forgotPassword({
    collection: 'admins',
    data: { email: other.email },
    disableEmail: true,
  })
  await confirm(cms, person, cookie)
  expect((await change(other.id, { password: 'second-password' })).status).toBe(200)

  const body = { token, password: 'evil-password' }
  expect((await cms.call('/admins/reset-password', { body })).status).toBe(403)
})

test('does not mark a user as changed by signing in or confirming', async () => {
  const readUser = () =>
    cms.payload.findByID({ collection: 'admins', id: person.id, showHiddenFields: true })
  const before = await readUser()
  await confirm(cms, person, await signIn(cms, person))

  const after = await readUser()
  expect(after.updatedAt).toBe(before.updatedAt)
  expect(after.loginAttempts).toBe(before.loginAttempts)
})

test('asks to confirm a new password that a hook of the site hides', async () => {
  const { beforeChange } = cms.payload.collections.admins.config.hooks
  beforeChange.unshift(({ data: { password: _, ...data } }) => data)
  const body = { password: 'second-password' }
  const { code } = await cms.call(`/admins/${person.id}`, { method: 'PATCH', cookie, body })
  beforeChange.shift()

  expect(code).toBe('confirm_required')
  expect((await cms.call('/mfa/login', { body: { ...body, email: person.email } })).status).toBe(
    401,
  )
})

test.each(['beforeLogin', 'afterLogin'] as const)(
  'still asks to confirm after a password reset that fails in %s',
  async (name) => {
    const { payload } = cms
    const { email } = other
    const token = await payload.forgotPassword({
      collection: 'admins',
      data: { email },
      disableEmail: true,
    })
    const user = { ...person, collection: 'admins', _sid: 'session' } as unknown as TypedUser
    const req = await createLocalReq({ user }, payload)
    const hooks = payload.collections.admins.config.hooks[name]
    hooks.push(() => {
      throw new Error('refused by the site')
    })
    const body = { token, password: 'second-password' }
    const reset = payload.resetPassword({
      collection: 'admins',
      data: body,
      overrideAccess: false,
      req,
    })
    await expect(reset).rejects.toThrow('refused by the site')
    hooks.pop()

    const data = { email: `${randomUUID()}@example.test` }
    const change = payload.update({
      collection: 'admins',
      id: other.id,
      data,
      overrideAccess: false,
      req,
    })
    await expect(change).rejects.toThrow()
    expect(req.user).toBeNull()
  },
)

test('asks before the removal of a key that was saved without its checkbox', async () => {
  const owner = await createPerson(cms, { apiKey: randomUUID() })
  expect((await change(owner.id, { enableAPIKey: false })).code).toBe('confirm_required')
  expect((await change(other.id, { enableAPIKey: false })).status).toBe(200)
})

test('logs a wrong address at most once a minute', async () => {
  goForward(5)
  const warn = vi.spyOn(cms.payload.logger, 'warn')
  const headers = { origin: 'https://evil.test' }
  for (let attempt = 0; attempt < 3; attempt += 1) await cms.call('/mfa/login', { headers })
  expect(warn).toHaveBeenCalledExactlyOnceWith(
    { origin: 'https://evil.test', expected: ORIGIN },
    expect.stringContaining('serverURL'),
  )
  warn.mockRestore()
})
