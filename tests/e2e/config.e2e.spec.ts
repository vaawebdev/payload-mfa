import type { CollectionConfig, CollectionSlug, Config, Payload } from 'payload'
import { expect, test } from 'vitest'
import { mfa } from '../../src'

type Setup = {
  users?: Partial<CollectionConfig>
  config?: Partial<Config>
  serverURL?: string
  confirmCollections?: CollectionSlug[]
}

const applyPlugin = async ({ users, config, ...options }: Setup) => {
  const plugin = mfa({
    name: 'Test CMS',
    serverURL: 'http://localhost:3999',
    ...options,
    generateCodeEmail: async () => ({ subject: '', html: '' }),
    generateNoticeEmail: async () => ({ subject: '', html: '' }),
  })
  const collections = [{ slug: 'admins', auth: true, fields: [], ...users }]
  const email = async () => ({})
  return plugin({ secret: 'test', email, collections, ...config } as unknown as Config)
}

test.each<[string, Partial<CollectionConfig>]>([
  ['trash', { trash: true }],
  ['versions', { versions: true }],
  ['folders', { folders: true }],
  ['no limit on wrong passwords', { auth: { maxLoginAttempts: 0 } }],
  ['usernames', { auth: { loginWithUsername: true } }],
  ['API keys that can be revealed', { auth: { useAPIKey: { reveal: true } } }],
  ['no sessions', { auth: { useSessions: false } }],
])('refuses a users collection with %s', async (_, users) => {
  await expect(applyPlugin({ users })).rejects.toThrow('mfa:')
})

test('refuses a database without transactions', async () => {
  const { onInit } = await applyPlugin({})
  const payload = { db: { beginTransaction: async () => null } } as unknown as Payload
  await expect(onInit?.(payload)).rejects.toThrow('transactions')
})

test('refuses an unknown collection to confirm', async () => {
  await expect(applyPlugin({ confirmCollections: ['missing'] })).rejects.toThrow('missing')
  await expect(applyPlugin({})).resolves.toBeDefined()
})

test.each<[string, Partial<Config>]>([
  ['no email adapter', { email: undefined }],
  ['its own login view', { admin: { components: { views: { login: { Component: '/login' } } } } }],
  ['automatic sign-in', { admin: { autoLogin: { email: 'a@example.test', password: 'x' } } }],
])('refuses a config with %s', async (_, config) => {
  await expect(applyPlugin({ config })).rejects.toThrow('mfa:')
})

test.each(['example.com', 'localhost:3000', ''])('refuses "%s" as serverURL', async (serverURL) => {
  await expect(applyPlugin({ serverURL })).rejects.toThrow('serverURL')
})
