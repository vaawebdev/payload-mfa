import { attemptChallenge } from '../challenges/attempt-challenge.ts'
import { challengeExpired } from '../challenges/challenge-expired.ts'
import { passStep } from '../challenges/pass-step.ts'
import { withCodeLimit } from '../methods/with-code-limit.ts'
import { assertNotLocked } from '../sessions/assert-not-locked.ts'
import { findUser } from '../sessions/find-user.ts'
import { runWithLockedUser } from '../sessions/run-with-locked-user.ts'
import { startSession } from '../sessions/start-session.ts'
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
    assertNotLocked(await findUser(req, userKey))
    return withCodeLimit(payload, options, { userKey, method: body.method }, () =>
      runWithLockedUser(req, userKey, async (user) => {
        assertNotLocked(user)
        await passStep(req, options, { challenge, user, answer: body })
        return startSession(req, options, { user, passedSecondStep: true })
      }),
    )
  },
})
