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
  call: (route: string, options?: CallOptions) => Promise<Reply>
}

export const startCms = async (options: Partial<MfaPluginConfig> = {}): Promise<Cms> => {
  const mails: SendEmailOptions[] = []
  const outage = { isOn: false }
  const directory = await mkdtemp(path.join(tmpdir(), 'payload-mfa-'))
  const config = await buildConfig({
    secret: 'test-secret',
    telemetry: false,
    logger: { options: { level: 'silent' } },
    typescript: { autoGenerate: false },
    db: sqliteAdapter({
      client: { url: `file:${path.join(directory, 'cms.db')}` },
      transactionOptions: {},
    }),
    email: () => ({
      name: 'test',
      defaultFromAddress: 'cms@example.test',
      defaultFromName: 'CMS',
      sendEmail: async (mail) => {
        if (outage.isOn) throw new Error('the mail server is down')
        mails.push(mail)
      },
    }),
    collections: [
      {
        slug: 'admins',
        auth: { useAPIKey: true, verify: true },
        fields: [{ name: 'blocked', type: 'checkbox' }],
        hooks: {
          beforeLogin: [
            async ({ req, user }) => {
              const { blocked } = await req.payload.findByID({
                collection: 'admins',
                id: user.id,
                req,
              })
              if (blocked || user.collection !== 'admins') throw new Error('blocked')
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

  return { payload, mails, outage, confirmationCookies, call }
}
