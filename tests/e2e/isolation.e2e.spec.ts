import { expect, test } from 'vitest'
import { startCms } from '../helpers/cms'
import { createPerson, signIn } from '../helpers/people'

const isPostgres = process.env.TEST_DATABASE_URL?.startsWith('postgres:')

test.runIf(isPostgres)('answers at the same moment with a stricter isolation level', async () => {
  const cms = await startCms({}, 'repeatable read')
  const cookie = await signIn(cms, await createPerson(cms))
  const body = { kind: 'passkey' }
  const replies = await Promise.all(
    Array.from({ length: 6 }, () => cms.call('/mfa/credentials/options', { cookie, body })),
  )
  expect(replies.map(({ status }) => status)).toEqual(Array(6).fill(200))
})
