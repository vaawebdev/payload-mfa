import { appendFile } from 'node:fs/promises'
import path from 'node:path'
import { postgresAdapter } from '@payloadcms/db-postgres'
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
  db: postgresAdapter({
    pool: { connectionString: process.env.TEST_DATABASE_URL },
    schemaName: path.basename(directory),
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
