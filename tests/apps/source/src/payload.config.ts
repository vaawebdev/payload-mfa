import { appendFile } from 'node:fs/promises'
import path from 'node:path'
import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { mfa } from '@vaawebdev/payload-mfa'
import { buildConfig } from 'payload'

const directory = process.cwd()

export default buildConfig({
  secret: 'test-secret',
  serverURL: 'http://localhost:3999',
  telemetry: false,
  typescript: { autoGenerate: false },
  admin: {
    user: 'admins',
    importMap: { baseDir: path.join(directory, 'src') },
    autoLogin: { email: 'admin@example.test', prefillOnly: true },
  },
  collections: [{ slug: 'admins', auth: true, fields: [] }],
  db: sqliteAdapter({
    client: { url: `file:${path.join(directory, 'cms.db')}` },
    transactionOptions: {},
  }),
  email: () => ({
    name: 'test',
    defaultFromAddress: 'cms@example.test',
    defaultFromName: 'CMS',
    sendEmail: ({ subject }) => appendFile(path.join(directory, 'mails.log'), `${subject}\n`),
  }),
  plugins: [
    mfa({
      name: 'Test CMS',
      generateCodeEmail: async ({ code }) => ({ subject: `code ${code}`, html: code }),
      generateNoticeEmail: async ({ title }) => ({ subject: `notice ${title}`, html: title }),
    }),
  ],
})
