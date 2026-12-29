import { attemptChallenge } from '../challenges/attempt-challenge.ts'
import { challengeExpired } from '../challenges/challenge-expired.ts'
import { finishChallenge } from '../challenges/finish-challenge.ts'
import { passStep } from '../challenges/pass-step.ts'
import { assertNotLocked } from '../sessions/assert-not-locked.ts'
import { findVerifiedUser } from '../sessions/find-user.ts'
import { openSession } from '../sessions/open-session.ts'
import { createEndpoint } from './create-endpoint.ts'
import { readStep } from './request-bodies.ts'

export const loginVerify = createEndpoint({
  method: 'post',
  path: '/mfa/login/verify',
  readBody: readStep,
  run: async ({ req, options, body }) => {
    const { payload } = req
    const challenge = await attemptChallenge(payload, { token: body.token, purpose: 'sign_in' })
    const { userKey } = challenge
    if (!userKey) throw challengeExpired()
    const user = await findVerifiedUser(payload, userKey)
    assertNotLocked(user)
    await passStep(payload, options, { challenge, userKey, email: user.email, answer: body })
    return openSession(req, options, {
      userKey,
      passedSecondStep: true,
      checkUser: async (lockedUser) => {
        assertNotLocked(lockedUser)
        await finishChallenge(req, challenge)
      },
    })
  },
})
