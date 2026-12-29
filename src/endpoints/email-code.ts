import { extendChallenge } from '../challenges/extend-challenge.ts'
import { findChallenge } from '../challenges/find-challenge.ts'
import { getStatus } from '../methods/get-status.ts'
import { listMethods } from '../methods/list-methods.ts'
import { sendEmailCode } from '../methods/send-email-code.ts'
import { MfaError } from '../mfa-error.ts'
import { assertVerified } from '../sessions/assert-verified.ts'
import { findUser } from '../sessions/find-user.ts'
import { createEndpoint } from './create-endpoint.ts'
import { readTokenOnly } from './request-bodies.ts'

export const emailCode = createEndpoint({
  method: 'post',
  path: '/mfa/email-code',
  readBody: readTokenOnly,
  run: async ({ req, options, body }) => {
    const { payload } = req
    const challenge = await findChallenge(payload, body.token)
    const { userKey, purpose } = challenge
    if (
      !userKey ||
      purpose === 'register' ||
      !listMethods(options, await getStatus(req, userKey)).includes('email')
    ) {
      throw new MfaError('method_unavailable', 'Use another way to verify.')
    }
    const user = await findUser(req, userKey)
    assertVerified(payload, user)
    const resendInSeconds = await sendEmailCode(payload, options, { userKey, email: user.email })
    await extendChallenge(payload, challenge)
    return { resendInSeconds }
  },
})
