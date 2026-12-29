import { attemptChallenge } from '../challenges/attempt-challenge.ts'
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
    const userId = String(challenge.userId)
    const { email } = await findVerifiedUser(payload, userId)
    await passStep(payload, options, { challenge, userId, email, answer: body })
    return openSession(req, options, {
      userId,
      passedSecondStep: true,
      checkUser: async (user) => {
        assertNotLocked(user)
        await finishChallenge(req, challenge)
      },
    })
  },
})
