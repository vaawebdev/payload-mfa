import config from '@payload-config'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
await payload.create({
  collection: 'admins',
  data: { email: 'admin@example.test', password: 'first-password' },
})
await payload.create({
  collection: 'admins',
  data: { email: 'former@example.test', password: 'first-password' },
})
await payload.create({
  collection: 'admins',
  data: { email: 'guest@example.test', password: 'first-password' },
})
process.exit(0)
