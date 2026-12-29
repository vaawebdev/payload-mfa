import { beforeAll, beforeEach, expect, test, vi } from 'vitest'
import { resetUser } from '../../src'
import {
  MFA_ACCOUNTS,
  MFA_CHALLENGES,
  MFA_CREDENTIALS,
  MFA_RECOVERY_CODES,
} from '../../src/constants'
import type { Authenticator } from '../helpers/authenticator'
import { startCms, type Cms } from '../helpers/cms'
import {
  addPasskey,
  confirm,
  createPerson,
  getSignedInEmail,
  signIn,
  signInWithPasskey,
  startSignIn,
  type Person,
} from '../helpers/people'

const PRIVATE_COLLECTIONS = [MFA_ACCOUNTS, MFA_CHALLENGES, MFA_CREDENTIALS, MFA_RECOVERY_CODES]

let cms: Cms
let isResetAllowed: boolean
let person: Person
let personCookie: string
let device: Authenticator
let admin: Person
let adminCookie: string

beforeAll(async () => {
  cms = await startCms({ canResetUser: () => isResetAllowed })
})

beforeEach(async () => {
  isResetAllowed = true
  person = await createPerson(cms)
  personCookie = await signIn(cms, person)
  device = (await addPasskey(cms, person, personCookie)).device
  admin = await createPerson(cms)
  adminCookie = await signIn(cms, admin)
})

const reset = async ({ id }: Person) => {
  await confirm(cms, admin, adminCookie)
  return cms.call(`/mfa/users/${id}/reset`, { cookie: adminCookie })
}

const countRows = async () => {
  const where = { userKey: { equals: `admins:${person.id}` } }
  const counts = await Promise.all(
    PRIVATE_COLLECTIONS.map((collection) => cms.payload.count({ collection, where })),
  )
  return counts.reduce((sum, { totalDocs }) => sum + totalDocs, 0)
}

test('lets an admin reset a user, who is told and signs in by email again', async () => {
  expect((await reset(person)).status).toBe(200)

  expect((await signInWithPasskey(cms, device)).reply.cookie).toBeUndefined()
  expect(await getSignedInEmail(cms, personCookie)).toBeUndefined()
  expect(cms.mails.findLast(({ to }) => to === person.email)?.html).toBe(
    'Your sign-in methods were reset',
  )
  expect(await getSignedInEmail(cms, await signIn(cms, person))).toBe(person.email)
})

test('resets a user who is not verified', async () => {
  const data = { _verified: false }
  await cms.payload.update({ collection: 'admins', id: person.id, data })
  expect((await reset(person)).status).toBe(200)
  expect((await signInWithPasskey(cms, device)).reply.cookie).toBeUndefined()

  await cms.payload.update({ collection: 'admins', id: person.id, data: { _verified: true } })
  expect((await signInWithPasskey(cms, device)).reply.cookie).toBeUndefined()
})

test('lets a user in after a reset when wrong passwords locked them out', async () => {
  const lockUntil = new Date(Date.now() + 60_000).toISOString()
  const data = { lockUntil, loginAttempts: 5 }
  await cms.payload.db.updateOne({ collection: 'admins', id: person.id, data })
  expect((await reset(person)).status).toBe(200)
  expect(await getSignedInEmail(cms, await signIn(cms, person))).toBe(person.email)
})

test('ignores the methods of a user of another collection with the same ID', async () => {
  const methods = { collection: MFA_CREDENTIALS, where: { kind: { equals: 'passkey' } } } as const
  const { docs } = await cms.payload.db.find({ ...methods, pagination: false, sort: '-createdAt' })
  const data = { userKey: `customers:${person.id}` }
  await cms.payload.db.updateOne({ collection: MFA_CREDENTIALS, id: docs[0]!.id, data })

  expect((await signInWithPasskey(cms, device)).reply.cookie).toBeUndefined()
  expect((await startSignIn(cms, person)).methods).not.toContain('passkey')
})

test('refuses a reset of yourself or without permission', async () => {
  expect((await reset(admin)).status).toBe(403)
  expect((await reset({ ...admin, id: `0${admin.id}` })).status).not.toBe(200)
  isResetAllowed = false
  expect((await reset(person)).status).toBe(403)
  expect((await signInWithPasskey(cms, device)).reply.cookie).toBeDefined()
})

test('removes everything about a deleted user', async () => {
  expect(await countRows()).toBeGreaterThan(0)
  await confirm(cms, admin, adminCookie)
  await cms.call(`/admins/${person.id}`, { method: 'DELETE', cookie: adminCookie })
  expect(await countRows()).toBe(0)
})

test.each(PRIVATE_COLLECTIONS)('hides %s from the API', async (collection) => {
  const { status } = await cms.call(`/${collection}`, { method: 'GET', cookie: adminCookie })
  expect(status).toBe(403)
})

test('writes nothing for a change from someone who is not signed in', async () => {
  const updateOne = vi.spyOn(cms.payload.db, 'updateOne')
  const body = { blocked: true }
  expect((await cms.call(`/admins/${person.id}`, { method: 'PATCH', body })).status).toBe(403)
  expect(updateOne).not.toHaveBeenCalled()
  updateOne.mockRestore()
})

test('says so when a script resets a user that does not exist', async () => {
  const stranger = await createPerson(cms)
  await cms.payload.db.deleteOne({ collection: 'admins', where: { id: { equals: stranger.id } } })
  await expect(resetUser(cms.payload, stranger.id)).rejects.toThrow('there is no user with the ID')
})
