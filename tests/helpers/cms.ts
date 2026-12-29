import { randomUUID } from 'node:crypto'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { sqliteAdapter } from '@payloadcms/db-sqlite'
import {
  buildConfig,
  getPayload,
  handleEndpoints,
  type Payload,
  type SendEmailOptions,
} from 'payload'
import { mfa, type MfaPluginConfig } from '../../src'
import type { MfaStatusOutput, MfaStepOutput } from '../../src/types'
import type { PasskeyCreation } from './authenticator'

export const ORIGIN = 'http://localhost:3999'

export type ReplyData = Partial<MfaStepOutput & MfaStatusOutput> & {
  code?: string
  message?: string
  secret?: string
  isConfirmed?: boolean
  registrationOptions?: PasskeyCreation
  user?: { email: string } | null
  doc?: { id: number }
  docs?: { id: number }[]
  errors?: { data?: { code?: string } }[]
}

export type Reply = {
  status: number
  code?: string
  cookie?: string
  data: ReplyData
}

export type CallOptions = {
  method?: string
  body?: unknown
  cookie?: string
  headers?: Record<string, string>
}

export type Cms = {
  payload: Payload
  mails: SendEmailOptions[]
  outage: { isOn: boolean }
  confirmationCookies: Map<string, string>
  hookRuns: string[]
  call: (route: string, options?: CallOptions) => Promise<Reply>
}

export type IsolationLevel = 'read committed' | 'repeatable read'

const createDatabase = async (isolationLevel: IsolationLevel) => {
  const url = process.env.TEST_DATABASE_URL ?? ''
  const name = `mfa-${randomUUID()}`
  if (url.startsWith('mongodb:')) {
    const { mongooseAdapter } = await import('@payloadcms/db-mongodb')
    return mongooseAdapter({ url, connectOptions: { dbName: name } })
  }
  if (url.startsWith('postgres:')) {
    const { postgresAdapter } = await import('@payloadcms/db-postgres')
    return postgresAdapter({
      pool: { connectionString: url },
      schemaName: name,
      transactionOptions: { isolationLevel },
    })
  }
  const directory = await mkdtemp(path.join(tmpdir(), 'payload-mfa-'))
  return sqliteAdapter({
    client: { url: `file:${path.join(directory, 'cms.db')}` },
    transactionOptions: {},
  })
}

export const startCms = async (
  options: Partial<MfaPluginConfig> = {},
  isolationLevel: IsolationLevel = 'read committed',
): Promise<Cms> => {
  const mails: SendEmailOptions[] = []
  const outage = { isOn: false }
  const hookRuns: string[] = []
  const config = await buildConfig({
    secret: 'test-secret',
    telemetry: false,
    logger: { options: { level: 'silent' } },
    typescript: { autoGenerate: false },
    db: await createDatabase(isolationLevel),
    email: () => ({
      name: 'test',
      defaultFromAddress: 'cms@example.test',
      defaultFromName: 'CMS',
      sendEmail: async (mail) => {
        if (outage.isOn) throw new Error('the mail server is down')
        mails.push(mail)
      },
    }),
    admin: { user: 'admins' },
    collections: [
      { slug: 'customers', auth: true, fields: [] },
      {
        slug: 'admins',
        auth: { useAPIKey: true, verify: true, forgotPassword: { minRequestInterval: 0 } },
        fields: [
          { name: 'blocked', type: 'checkbox' },
          { name: 'links', type: 'array', fields: [{ name: 'url', type: 'text' }] },
          { name: 'isTracked', type: 'checkbox' },
          { name: 'lastSignIn', type: 'date' },
          { name: 'signInCount', type: 'number', defaultValue: 0 },
        ],
        hooks: {
          beforeLogin: [
            async ({ req, user }) => {
              const { blocked } = await req.payload.findByID({
                collection: 'admins',
                id: user.id,
                req,
              })
              req.context.note = 'kept'
              hookRuns.push(`before ${user.email}`)
              if (blocked || user.collection !== 'admins') throw new Error('blocked')
              if (!user.isTracked) return
              await req.payload.update({
                collection: 'admins',
                id: user.id,
                data: { signInCount: user.signInCount + 1 },
                req,
              })
            },
          ],
          afterLogin: [
            async ({ context, req, user }) => {
              hookRuns.push(`after ${user.email} ${String(context.note)}`)
              if (!user.isTracked) return
              await req.payload.update({
                collection: 'admins',
                id: user.id,
                data: { lastSignIn: new Date().toISOString() },
                req,
              })
            },
          ],
        },
      },
      { slug: 'keys', auth: { useAPIKey: true, disableLocalStrategy: true }, fields: [] },
    ],
    plugins: [
      mfa({
        name: 'Test CMS',
        serverURL: ORIGIN,
        confirmCollections: ['keys'],
        generateCodeEmail: async ({ code }) => ({ subject: 'code', html: code }),
        generateNoticeEmail: async ({ title }) => ({ subject: 'notice', html: title }),
        ...options,
      }),
    ],
  })
  const payload = await getPayload({ config })
  if ('collections' in payload.db) {
    const models = Object.values(payload.db.collections as Record<string, { init: () => unknown }>)
    await Promise.all(models.map((model) => model.init()))
  }

  const confirmationCookies = new Map<string, string>()

  const call = async (
    route: string,
    { method = 'POST', body, cookie, headers }: CallOptions = {},
  ): Promise<Reply> => {
    const cookies = [cookie, cookie && confirmationCookies.get(cookie)].filter(Boolean).join('; ')
    const request = new Request(`${ORIGIN}/api${route}`, {
      method,
      headers: {
        'content-type': 'application/json',
        ...(cookies && { cookie: cookies }),
        ...headers,
      },
      body: body ? JSON.stringify(body) : undefined,
    })
    const response = await handleEndpoints({ config, request })
    const setCookies = response.headers.getSetCookie().map((value) => value.split(';')[0]!)
    const setCookie = setCookies[0]
    const confirmation = setCookies.find((value) => value.includes('mfa-confirmation'))
    const session = cookie ?? setCookie
    if (session && confirmation) confirmationCookies.set(session, confirmation)
    const data = ((await response.json().catch(() => null)) ?? {}) as ReplyData
    return {
      status: response.status,
      code: data.code ?? data.errors?.[0]?.data?.code,
      cookie: setCookie,
      data,
    }
  }

  return { payload, mails, outage, confirmationCookies, hookRuns, call }
}
