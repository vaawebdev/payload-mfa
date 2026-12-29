import { beforeAll, describe, expect, test } from 'vitest'
import { startCms, type Cms } from '../helpers/cms'
import { createPerson, signIn } from '../helpers/people'

let cms: Cms
let cookie: string

beforeAll(async () => {
  cms = await startCms()
  cookie = await signIn(cms, await createPerson(cms))
})

const credential = {
  id: 'id',
  rawId: 'id',
  type: 'public-key',
  response: { clientDataJSON: 'data' },
}

const matchAnything = { not_equals: null }

describe.each([
  ['/mfa/login', { email: 'a@example.test', password: 'password' }],
  ['/mfa/email-code', { token: 'token' }],
  ['/mfa/login/verify', { token: 'token', method: 'email', code: '123456' }],
  ['/mfa/login/verify', { token: 'token', method: 'passkey', credential }],
  ['/mfa/confirm/verify', { token: 'token', method: 'totp', code: '123456' }],
  ['/mfa/passkey-login', { token: 'token', credential }],
  ['/mfa/totp', { token: 'token', code: '123456' }],
  ['/mfa/credentials', { token: 'token', credential }],
  ['/mfa/credentials/options', { kind: 'passkey' }],
])('%s with %o', (route, body) => {
  const send = async (value: unknown) => (await cms.call(route, { cookie, body: value })).code

  test('refuses a body that is not an object', async () => {
    expect(await Promise.all([undefined, 'text', 1, [body]].map(send))).toEqual(
      Array(4).fill('bad_request'),
    )
  })

  test.each(Object.keys(body))('refuses a missing, wrong or huge `%s`', async (field) => {
    const values = [undefined, null, 1, [], {}, matchAnything, 'x'.repeat(10_000)]
    const codes = await Promise.all(values.map((value) => send({ ...body, [field]: value })))
    expect(codes).toEqual(values.map(() => 'bad_request'))
  })
})

test.each([
  { ...credential, id: matchAnything },
  { ...credential, rawId: 1 },
  { ...credential, type: 'other' },
  { ...credential, response: null },
  { ...credential, response: { clientDataJSON: {} } },
])('refuses the passkey answer %o', async (answer) => {
  const { code } = await cms.call('/mfa/passkey-login', {
    body: { token: 'token', credential: answer },
  })
  expect(code).toBe('bad_request')
})

test.each([undefined, 1, {}, '', '   ', 'x'.repeat(65)])(
  'refuses the passkey name %o',
  async (name) => {
    const { code } = await cms.call('/mfa/credentials/1', {
      method: 'PATCH',
      cookie,
      body: { name },
    })
    expect(code).toBe('bad_request')
  },
)

test('ignores spaces around an email and a code', async () => {
  const { email, password } = await createPerson(cms)
  const { data } = await cms.call('/mfa/login', { body: { email: ` ${email} `, password } })
  const mail = cms.mails.findLast(({ to, subject }) => to === email && subject === 'code')
  const { status } = await cms.call('/mfa/login/verify', {
    body: { token: data.token, method: 'email', code: ` ${String(mail?.html)} ` },
  })
  expect(status).toBe(200)
})
