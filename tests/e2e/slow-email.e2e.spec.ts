import { afterEach, expect, test, vi } from 'vitest'
import { startCms } from '../helpers/cms'
import { createPerson, getEmailedCode, startSignIn } from '../helpers/people'

afterEach(() => {
  vi.useRealTimers()
})

test('keeps the newest code when an older email fails late', async () => {
  const firstEmail = Promise.withResolvers<never>()
  const generateCodeEmail = vi
    .fn(async ({ code }: { code: string }) => ({ subject: 'code', html: code }))
    .mockImplementationOnce(() => firstEmail.promise)
  const cms = await startCms({ generateCodeEmail })
  const person = await createPerson(cms)

  const firstSignIn = startSignIn(cms, person)
  await vi.waitFor(() => expect(generateCodeEmail).toHaveBeenCalledOnce())
  vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + 61_000 })
  const { token } = await startSignIn(cms, person)
  firstEmail.reject(new Error('timeout'))
  await firstSignIn

  const { status } = await cms.call('/mfa/login/verify', {
    body: { token, method: 'email', code: getEmailedCode(cms, person.email) },
  })
  expect(status).toBe(200)
})
