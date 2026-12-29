import type { CollectionConfig, CollectionSlug, Config, Payload } from 'payload'
import { expect, test } from 'vitest'
import { mfa } from '../../src'

type Setup = {
  users?: Partial<CollectionConfig>
  config?: Partial<Config>
  serverURL?: string
  confirmCollections?: CollectionSlug[]
  disabled?: boolean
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

test('keeps its components in the import map while it is disabled', async () => {
  const collectPaths = (config: Config) => {
    const json = JSON.stringify([config.admin, config.collections])
    return new Set(json.match(/@vaawebdev\/payload-mfa\/\w+#\w+/g))
  }
  const confirmCollections = ['keys']
  const collections = [
    { slug: 'admins', auth: true, fields: [] },
    { slug: 'keys', fields: [] },
  ]
  const setup = { confirmCollections, config: { collections } }
  const enabled = collectPaths(await applyPlugin(setup))
  expect(enabled.size).toBeGreaterThan(0)
  expect(collectPaths(await applyPlugin({ ...setup, disabled: true }))).toEqual(enabled)
})

test('turns off the admin actions that cannot ask to confirm', async () => {
  const setup = (keys: object) => ({
    confirmCollections: ['keys'],
    config: {
      collections: [
        { slug: 'admins', auth: true, fields: [] },
        { slug: 'keys', fields: [], ...keys },
      ],
    },
  })
  await expect(applyPlugin(setup({ orderable: true }))).rejects.toThrow('orderable')

  const { collections } = await applyPlugin(setup({ upload: { staticDir: 'keys' } }))
  const keys = collections?.find(({ slug }) => slug === 'keys')
  expect(keys?.upload).toEqual({ staticDir: 'keys', bulkUpload: false })
  expect(keys?.admin?.disableCopyToLocale).toBe(true)
})

test.each([
  ['staff', { user: 'staff' }],
  ['customers', {}],
])('protects the "%s" collection for the admin config %o', async (protectedSlug, admin) => {
  const collections = ['customers', 'staff'].map((slug) => ({ slug, auth: true, fields: [] }))
  const config = await applyPlugin({ config: { admin, collections } })
  const slugs = config.collections
    ?.filter(({ hooks }) => hooks?.beforeLogin)
    .map(({ slug }) => slug)
  expect(slugs).toEqual([protectedSlug])
})
