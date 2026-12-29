import { randomUUID } from 'node:crypto'
import { TOTP } from 'otpauth'
import { vi } from 'vitest'
import { MFA_CREDENTIALS } from '../../src/constants'
import { createAuthenticator, type Authenticator, type PasskeyAnswerOptions } from './authenticator'
import type { Cms, Reply } from './cms'

export type Person = {
  id: number | string
  email: string
  password: string
}

export const createPerson = async (
  { payload }: Cms,
  data: Record<string, unknown> = {},
): Promise<Person> => {
  const login = { email: `${randomUUID()}@example.test`, password: 'first-password' }
  const { id } = await payload.create({
    collection: 'admins',
    data: { ...login, _verified: true, ...data },
    disableVerificationEmail: true,
  })
  return { id, ...login }
}

export const getEmailedCode = ({ mails }: Cms, email: string): string => {
  const html = mails.findLast(({ to, subject }) => to === email && subject === 'code')?.html
  return typeof html === 'string' ? html : ''
}

export const startSignIn = async ({ call }: Cms, { email, password }: Person) =>
  (await call('/mfa/login', { body: { email, password } })).data

export const answerSignIn = async (
  cms: Cms,
  person: Person,
  answer: { method: string; code: string },
): Promise<Reply> => {
  const { token } = await startSignIn(cms, person)
  return cms.call('/mfa/login/verify', { body: { token, ...answer } })
}

export const signIn = async (cms: Cms, person: Person): Promise<string> => {
  const { token } = await startSignIn(cms, person)
  const code = getEmailedCode(cms, person.email)
  const { cookie } = await cms.call('/mfa/login/verify', { body: { token, method: 'email', code } })
  return cookie!
}

export const signInWithPasskey = async (
  { call }: Cms,
  device: Authenticator,
  how?: PasskeyAnswerOptions,
) => {
  const { data } = await call('/mfa/passkey-login/options')
  const body = { token: data.token, credential: device.answer(data.passkeyOptions!, how) }
  return { body, reply: await call('/mfa/passkey-login', { body }) }
}

export const getSignedInEmail = async ({ call }: Cms, cookie?: string) =>
  (await call('/admins/me', { method: 'GET', cookie })).data.user?.email

export const confirm = async (
  cms: Cms,
  person: Person,
  cookie: string,
  device?: Authenticator,
): Promise<Reply> => {
  const { data } = await cms.call('/mfa/confirm', { cookie })
  const answer = device
    ? { method: 'passkey', credential: device.answer(data.passkeyOptions!) }
    : { method: 'email', code: getEmailedCode(cms, person.email) }
  return cms.call('/mfa/confirm/verify', { cookie, body: { token: data.token, ...answer } })
}

export const addPasskey = async (cms: Cms, person: Person, cookie: string) => {
  const device = createAuthenticator()
  await confirm(cms, person, cookie)
  const { data } = await cms.call('/mfa/credentials/options', { cookie, body: { kind: 'passkey' } })
  const credential = device.create(data.registrationOptions!)
  const added = await cms.call('/mfa/credentials', {
    cookie,
    body: { token: data.token, credential },
  })
  return { device, recoveryCodes: added.data.recoveryCodes!, status: added.data.status! }
}

export const addAuthenticatorApp = async (
  cms: Cms,
  person: Person,
  cookie: string,
  device?: Authenticator,
): Promise<TOTP> => {
  await confirm(cms, person, cookie, device)
  const { data } = await cms.call('/mfa/totp/setup', { cookie })
  const totp = new TOTP({ secret: data.secret })
  await cms.call('/mfa/totp', { cookie, body: { token: data.token, code: totp.generate() } })
  return totp
}

export const getNextCode = (totp: TOTP): string => totp.generate({ timestamp: Date.now() + 30_000 })

export const runAfterPasswordCheck = ({ payload }: Cms, task: () => Promise<unknown>): void => {
  const login = payload.login.bind(payload)
  vi.spyOn(payload, 'login').mockImplementationOnce(async (args) => {
    try {
      return await login(args)
    } finally {
      await task()
    }
  })
}

export const moveCredentials = ({ payload }: Cms, { id }: Person) =>
  payload.db.updateMany({
    collection: MFA_CREDENTIALS,
    where: { userKey: { equals: `admins:${id}` } },
    data: { rpId: 'old.example.test' },
  })
