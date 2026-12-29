import { setTimeout as wait } from 'node:timers/promises'
import { randomUUID } from 'node:crypto'
import { afterEach, beforeAll, expect, test, vi } from 'vitest'
import { resetUser } from '../../src'
import {
  MFA_ACCOUNTS,
  MFA_CHALLENGES,
  MFA_CREDENTIALS,
  MFA_RECOVERY_CODES,
} from '../../src/constants'
import { createAuthenticator } from '../helpers/authenticator'
import { extendChallenge } from '../../src/challenges/extend-challenge'
import { findChallenge } from '../../src/challenges/find-challenge'
import { updateAccount } from '../../src/methods/update-account'
import { startCms, type Cms } from '../helpers/cms'
import {
  addPasskey,
  answerSignIn,
  confirm,
  createPerson,
  getEmailedCode,
  getSignedInEmail,
  signIn,
  runAfterPasswordCheck,
  signInWithPasskey,
  startSignIn,
  type Person,
} from '../helpers/people'

let cms: Cms

beforeAll(async () => {
  cms = await startCms()
})

afterEach(() => {
  vi.restoreAllMocks()
})

const runAfter = (
  method: 'deleteMany' | 'findOne' | 'updateOne',
  slug: string,
  task: () => Promise<unknown>,
) => {
  const { db } = cms.payload
  const original = db[method].bind(db) as (args: { collection: string }) => Promise<unknown>
  let isDone = false
  const replaced = async (args: { collection: string }) => {
    const result = await original(args)
    if (isDone || args.collection !== slug) return result
    isDone = true
    await task()
    return result
  }
  vi.spyOn(db, method).mockImplementation(replaced as never)
}

test('refuses a passkey that a reset removes during the sign-in', async () => {
  const person = await createPerson(cms)
  const { device } = await addPasskey(cms, person, await signIn(cms, person))
  runAfter('findOne', MFA_CREDENTIALS, () => resetUser(cms.payload, person.id))

  const { reply } = await signInWithPasskey(cms, device)
  expect(reply.cookie).toBeUndefined()
  expect(reply.code).toBe('passkey_failed')
})

test.each([
  ['password', 'second-password'],
  ['email', 'second@example.test'],
])('refuses a sign-in when the %s changes right after the check', async (field, value) => {
  const person = await createPerson(cms)
  runAfterPasswordCheck(cms, () =>
    cms.payload.update({ collection: 'admins', id: person.id, data: { [field]: value } }),
  )

  expect((await startSignIn(cms, person)).token).toBeUndefined()
  expect(getEmailedCode(cms, person.email)).toBe('')
})

test('adds no passkey when its recovery codes cannot be saved', async () => {
  const person = await createPerson(cms)
  const cookie = await signIn(cms, person)
  const body = { kind: 'passkey' }
  const { data } = await cms.call('/mfa/credentials/options', { cookie, body })
  const credential = createAuthenticator().create(data.registrationOptions!)
  const save = () =>
    cms.call('/mfa/credentials', { cookie, body: { token: data.token, credential } })

  const { db } = cms.payload
  const create = db.create.bind(db)
  const failing = vi.spyOn(db, 'create').mockImplementation(((args: { collection: string }) => {
    if (args.collection === MFA_RECOVERY_CODES) throw new Error('the database is down')
    return create(args as never)
  }) as never)
  expect((await save()).status).toBe(500)
  failing.mockRestore()

  const where = { userKey: { equals: `admins:${person.id}` } }
  expect((await db.count({ collection: MFA_CREDENTIALS, where })).totalDocs).toBe(0)
  expect((await save()).data.recoveryCodes).toHaveLength(10)
})

const isSqlite = !process.env.TEST_DATABASE_URL

test.skipIf(isSqlite)('answers requests of the same person at the same moment', async () => {
  const person = await createPerson(cms)
  const cookie = await signIn(cms, person)
  const replies = await Promise.all(
    Array.from({ length: 8 }, () =>
      cms.call('/mfa/credentials/options', { cookie, body: { kind: 'passkey' } }),
    ),
  )
  expect(replies.map(({ status }) => status)).toEqual(Array(8).fill(200))
})

test.skipIf(isSqlite)('lets another person sign in while expired steps are removed', async () => {
  const first = await createPerson(cms)
  const second = await createPerson(cms)
  const expiresAt = new Date(0).toISOString()
  for (const userKey of [`admins:${first.id}`, `admins:${second.id}`, undefined]) {
    await cms.payload.db.create({
      collection: MFA_CHALLENGES,
      data: {
        purpose: 'sign_in',
        token: randomUUID(),
        attempts: 0,
        used: false,
        userKey,
        expiresAt,
      },
    })
  }

  let secondToken: string | undefined
  runAfter('deleteMany', MFA_CHALLENGES, async () => {
    secondToken = (await startSignIn(cms, second)).token
    await cms.call('/mfa/passkey-login/options', {})
  })
  expect((await startSignIn(cms, first)).token).toBeDefined()
  expect(secondToken).toBeDefined()

  const where = { expiresAt: { equals: expiresAt } }
  expect((await cms.payload.db.count({ collection: MFA_CHALLENGES, where })).totalDocs).toBe(0)
})

test.skipIf(isSqlite)('signs in with the right code while a wrong one is counted', async () => {
  const person = await createPerson(cms)
  const { token } = await startSignIn(cms, person)
  const { db } = cms.payload
  const updateOne = db.updateOne.bind(db)
  let attempt: Promise<unknown> | undefined
  vi.spyOn(db, 'updateOne').mockImplementation(async (args) => {
    const result = await updateOne(args)
    if (!attempt && args.collection === MFA_CHALLENGES && args.req?.transactionID) {
      attempt = updateAccount(cms.payload, {
        userKey: `admins:${person.id}`,
        data: { failures: { $inc: 1 } },
      })
      await wait(300)
    }
    return result
  })

  const body = { token, method: 'email', code: getEmailedCode(cms, person.email) }
  expect((await cms.call('/mfa/login/verify', { body })).status).toBe(200)
  expect(attempt).toBeDefined()
  await attempt
})

test('keeps the last passkey when its recovery codes cannot be removed', async () => {
  const person = await createPerson(cms)
  const cookie = await signIn(cms, person)
  const { device, status } = await addPasskey(cms, person, cookie)
  await confirm(cms, person, cookie, device)
  const { db } = cms.payload
  const deleteMany = db.deleteMany.bind(db)
  vi.spyOn(db, 'deleteMany').mockImplementation(async (args) => {
    if (args.collection === MFA_RECOVERY_CODES) throw new Error('the database is down')
    return deleteMany(args)
  })

  const route = `/mfa/credentials/${status.credentials[0]!.id}`
  expect((await cms.call(route, { method: 'DELETE', cookie })).status).toBe(500)
  expect((await signInWithPasskey(cms, device)).reply.cookie).toBeDefined()
})

test('refuses a code sent to the old address when the email changes meanwhile', async () => {
  const person = await createPerson(cms)
  const newPerson = { ...person, email: `new-${person.email}` }
  const { db } = cms.payload
  const updateOne = db.updateOne.bind(db)
  let isChanged = false
  vi.spyOn(db, 'updateOne').mockImplementation(async (args) => {
    if (!isChanged && args.collection === MFA_ACCOUNTS && args.data.emailCodeHash) {
      isChanged = true
      const data = { email: newPerson.email }
      await cms.payload.update({ collection: 'admins', id: person.id, data })
    }
    return updateOne(args)
  })
  await startSignIn(cms, person)
  expect(isChanged).toBe(true)

  const code = getEmailedCode(cms, person.email)
  expect(code).toHaveLength(6)
  const reply = await answerSignIn(cms, newPerson, { method: 'email', code })
  expect(reply.code).toBe('invalid_code')
})

test('refuses a passkey that its owner removes during the sign-in', async () => {
  const person = await createPerson(cms)
  const cookie = await signIn(cms, person)
  const { device, status } = await addPasskey(cms, person, cookie)
  await confirm(cms, person, cookie, device)
  const { token, passkeyOptions } = await startSignIn(cms, person)
  runAfter('updateOne', MFA_CHALLENGES, () =>
    cms.call(`/mfa/credentials/${status.credentials[0]!.id}`, { method: 'DELETE', cookie }),
  )

  const body = { token, method: 'passkey', credential: device.answer(passkeyOptions!) }
  const reply = await cms.call('/mfa/login/verify', { body })
  expect(reply.cookie).toBeUndefined()
  const where = { userKey: { equals: `admins:${person.id}` } }
  const { totalDocs } = await cms.payload.db.count({ collection: MFA_CREDENTIALS, where })
  expect(totalDocs).toBe(0)
})

test('refuses an old recovery code when the codes are replaced during the sign-in', async () => {
  const person = await createPerson(cms)
  const cookie = await signIn(cms, person)
  const { device, recoveryCodes } = await addPasskey(cms, person, cookie)
  await confirm(cms, person, cookie, device)
  runAfter('updateOne', MFA_CHALLENGES, () => cms.call('/mfa/recovery-codes', { cookie }))

  const reply = await answerSignIn(cms, person, { method: 'recovery', code: recoveryCodes[0]! })
  expect(reply.cookie).toBeUndefined()
  expect(reply.code).toBe('challenge_expired')
})

test('keeps a recovery code when wrong passwords lock the account meanwhile', async () => {
  const person = await createPerson(cms)
  const { recoveryCodes } = await addPasskey(cms, person, await signIn(cms, person))
  const { token } = await startSignIn(cms, person)
  const setLock = (lockUntil: string | null) =>
    cms.payload.db.updateOne({ collection: 'admins', id: person.id, data: { lockUntil } })
  await setLock(new Date(Date.now() + 60_000).toISOString())

  const body = { token, method: 'recovery', code: recoveryCodes[0]! }
  expect((await cms.call('/mfa/login/verify', { body })).status).toBe(401)
  await setLock(null)
  expect((await cms.call('/mfa/login/verify', { body })).status).toBe(200)
})

test('ends an unfinished sign-in with an emailed code when a passkey is added', async () => {
  const person = await createPerson(cms)
  const cookie = await signIn(cms, person)
  const { token } = await startSignIn(cms, person)
  await addPasskey(cms, person, cookie)

  const body = { token, method: 'email', code: getEmailedCode(cms, person.email) }
  expect((await cms.call('/mfa/login/verify', { body })).code).toBe('challenge_expired')
})

test.skipIf(isSqlite)('signs in while another request extends the same step', async () => {
  const person = await createPerson(cms)
  const { token } = await startSignIn(cms, person)
  const { db } = cms.payload
  const findOne = db.findOne.bind(db)
  let isExtended = false
  vi.spyOn(db, 'findOne').mockImplementation((async (args: Parameters<typeof findOne>[0]) => {
    const result = await findOne(args)
    if (!isExtended && args.collection === 'admins' && args.req?.transactionID) {
      isExtended = true
      await extendChallenge(cms.payload, await findChallenge(cms.payload, token!))
    }
    return result
  }) as never)

  const body = { token, method: 'email', code: getEmailedCode(cms, person.email) }
  expect((await cms.call('/mfa/login/verify', { body })).status).toBe(200)
  expect(isExtended).toBe(true)
})

test('counts no wrong code while wrong passwords lock the account', async () => {
  const person = await createPerson(cms)
  const { token } = await startSignIn(cms, person)
  const data = { lockUntil: new Date(Date.now() + 60_000).toISOString() }
  await cms.payload.db.updateOne({ collection: 'admins', id: person.id, data })

  const body = { token, method: 'email', code: getEmailedCode(cms, person.email) }
  expect((await cms.call('/mfa/login/verify', { body })).status).toBe(401)
  const account = await cms.payload.db.findOne<{ id: number; failures: number }>({
    collection: MFA_ACCOUNTS,
    where: { userKey: { equals: `admins:${person.id}` } },
  })
  expect(account!.failures).toBe(0)
})

test.skipIf(isSqlite).each([
  { route: () => '/admins/refresh-token', method: 'POST', body: {} },
  { route: () => '/admins/logout', method: 'POST', body: {} },
  { route: (id: Person['id']) => `/admins/${id}`, method: 'PATCH', body: { blocked: false } },
])('keeps sessions closed when a reset meets $method $body', async ({ route, method, body }) => {
  const person = await createPerson(cms)
  const stolenCookie = await signIn(cms, person)
  await updateAccount(cms.payload, {
    userKey: `admins:${person.id}`,
    data: { emailCodeSentAt: null },
  })
  const cookie = await signIn(cms, person)
  expect(await getSignedInEmail(cms, stolenCookie)).toBe(person.email)

  const { db } = cms.payload
  const findOne = db.findOne.bind(db)
  let reset: Promise<void> | undefined
  vi.spyOn(db, 'findOne').mockImplementation((async (args: Parameters<typeof findOne>[0]) => {
    const user = await findOne(args)
    if (!reset && args.collection === 'admins' && args.req?.transactionID) {
      reset = resetUser(cms.payload, person.id)
      await wait(400)
    }
    return user
  }) as never)
  await cms.call(route(person.id), { method, cookie, body })
  expect(reset).toBeDefined()
  await reset
  expect(await getSignedInEmail(cms, stolenCookie)).toBeUndefined()
})
