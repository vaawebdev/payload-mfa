import { TOTP } from 'otpauth'
import { beforeAll, expect, test, vi } from 'vitest'
import { updateAccount } from '../../src/methods/update-account'
import { startCms, type Cms } from '../helpers/cms'
import {
  addAuthenticatorApp,
  addPasskey,
  answerSignIn,
  confirm,
  createPerson,
  getEmailedCode,
  getNextCode,
  signIn,
  signInWithPasskey,
  startSignIn,
} from '../helpers/people'

const WRONG_CODE = 'aaaaa-aaaaa'

let cms: Cms

beforeAll(async () => {
  cms = await startCms()
})

const createPersonWithPasskey = async () => {
  const person = await createPerson(cms)
  const cookie = await signIn(cms, person)
  return { person, cookie, ...(await addPasskey(cms, person, cookie)) }
}

test('accepts each authenticator code once, even at the same moment', async () => {
  const person = await createPerson(cms)
  const totp = await addAuthenticatorApp(cms, person, await signIn(cms, person))
  const code = getNextCode(totp)

  const replies = await Promise.all(
    Array.from({ length: 4 }, () => answerSignIn(cms, person, { method: 'totp', code })),
  )
  expect(replies.filter(({ cookie }) => cookie)).toHaveLength(1)
})

const isSqlite = !process.env.TEST_DATABASE_URL

test.skipIf(isSqlite)('checks the same password at the same moment', async () => {
  const person = await createPerson(cms)
  const steps = await Promise.all(Array.from({ length: 4 }, () => startSignIn(cms, person)))
  expect(steps.map(({ token }) => typeof token)).toEqual(Array(4).fill('string'))
})

test('accepts each recovery code once', async () => {
  const { person, recoveryCodes } = await createPersonWithPasskey()
  const answer = { method: 'recovery', code: recoveryCodes[0]! }

  expect((await answerSignIn(cms, person, answer)).cookie).toBeDefined()
  expect((await answerSignIn(cms, person, answer)).cookie).toBeUndefined()
})

test('replaces old recovery codes with new ones', async () => {
  const { person, cookie, device, recoveryCodes } = await createPersonWithPasskey()
  cms.confirmationCookies.delete(cookie)
  expect((await cms.call('/mfa/recovery-codes', { cookie })).code).toBe('confirm_required')
  await confirm(cms, person, cookie, device)
  const { data } = await cms.call('/mfa/recovery-codes', { cookie })

  const useCode = (code: string) => answerSignIn(cms, person, { method: 'recovery', code })
  expect((await useCode(recoveryCodes[0]!)).cookie).toBeUndefined()
  expect((await useCode(data.recoveryCodes![0]!)).cookie).toBeDefined()
})

test('ends a sign-in after five wrong codes', async () => {
  const { person, recoveryCodes } = await createPersonWithPasskey()
  const { token } = await startSignIn(cms, person)
  const useCode = (code: string) =>
    cms.call('/mfa/login/verify', { body: { token, method: 'recovery', code } })

  for (let attempt = 0; attempt < 5; attempt += 1) {
    expect((await useCode(WRONG_CODE)).code).toBe('invalid_code')
  }
  expect((await useCode(recoveryCodes[0]!)).code).toBe('challenge_expired')
})

test('locks codes after ten wrong ones, but not the passkey', async () => {
  const { person, device, recoveryCodes } = await createPersonWithPasskey()
  const useCode = (code: string) => answerSignIn(cms, person, { method: 'recovery', code })

  for (let attempt = 0; attempt < 10; attempt += 1) await useCode(WRONG_CODE)
  expect((await useCode(recoveryCodes[0]!)).code).toBe('code_locked')
  expect((await signInWithPasskey(cms, device)).reply.cookie).toBeDefined()
  expect(cms.mails.findLast(({ to }) => to === person.email)?.subject).toBe('notice')
})

test('sends a new code for a sign-in, but not after five wrong ones', async () => {
  const person = await createPerson(cms)
  const { token } = await startSignIn(cms, person)
  const resend = () => cms.call('/mfa/email-code', { body: { token } })
  const useCode = (code: string) =>
    cms.call('/mfa/login/verify', { body: { token, method: 'email', code } })

  vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + 61_000 })
  const oldCode = getEmailedCode(cms, person.email)
  expect((await resend()).status).toBe(200)
  const newCode = getEmailedCode(cms, person.email)
  expect(newCode).not.toBe(oldCode)
  for (let attempt = 0; attempt < 5; attempt += 1) await useCode(WRONG_CODE)
  expect((await resend()).code).toBe('challenge_expired')
  vi.useRealTimers()

  expect((await answerSignIn(cms, person, { method: 'email', code: newCode })).cookie).toBeDefined()
})

test('does not finish an expired authenticator setup with a newer token', async () => {
  const person = await createPerson(cms)
  const cookie = await signIn(cms, person)
  const { data: setup } = await cms.call('/mfa/totp/setup', { cookie })
  vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + 11 * 60_000 })
  try {
    await confirm(cms, person, cookie)
    const body = { kind: 'passkey' }
    const { token } = (await cms.call('/mfa/credentials/options', { cookie, body })).data
    expect(token).toBeDefined()

    const code = new TOTP({ secret: setup.secret }).generate()
    const reply = await cms.call('/mfa/totp', { cookie, body: { token, code } })
    expect(reply.code).toBe('challenge_expired')
  } finally {
    vi.useRealTimers()
  }
})

test('tells the person when ten wrong codes lock their codes', async () => {
  const { person } = await createPersonWithPasskey()
  const countNotices = () =>
    cms.mails.filter(({ to, html }) => to === person.email && String(html).includes('locked'))
      .length
  const answer = { method: 'recovery', code: WRONG_CODE }
  for (let attempt = 0; attempt < 9; attempt += 1) await answerSignIn(cms, person, answer)
  expect(countNotices()).toBe(0)
  expect((await answerSignIn(cms, person, answer)).code).toBe('invalid_code')
  expect(countNotices()).toBe(1)
})

test('tells the person about a lock when other requests take up the last tries', async () => {
  const { person } = await createPersonWithPasskey()
  const { token } = await startSignIn(cms, person)
  await updateAccount(cms.payload, {
    userKey: `admins:${person.id}`,
    data: { failures: 10 },
  })
  const body = { token, method: 'email', code: WRONG_CODE }
  const replies = [
    await cms.call('/mfa/login/verify', { body }),
    await cms.call('/mfa/login/verify', { body }),
  ]
  expect(replies.map(({ code }) => code)).toEqual(['code_locked', 'code_locked'])
  const notices = cms.mails.filter(
    ({ to, html }) => to === person.email && String(html).includes('locked'),
  )
  expect(notices).toHaveLength(1)
})
