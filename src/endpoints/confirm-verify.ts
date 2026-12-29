import { attemptChallenge } from '../challenges/attempt-challenge.ts'
import { passStep } from '../challenges/pass-step.ts'
import { withCodeLimit } from '../methods/with-code-limit.ts'
import { getSession } from '../sessions/get-session.ts'
import { rememberConfirmation } from '../sessions/remember-confirmation.ts'
import { runWithLockedUser } from '../sessions/run-with-locked-user.ts'
import { createEndpoint } from './create-endpoint.ts'
import { readStep } from './request-bodies.ts'

export const confirmVerify = createEndpoint({
  method: 'post',
  path: '/mfa/confirm/verify',
  readBody: readStep,
  run: async ({ req, options, body }) => {
    const { payload } = req
    const session = getSession(req)
    const { userKey } = session
    const challenge = await attemptChallenge(payload, {
      token: body.token,
      purpose: 'confirm',
      userKey,
    })
    const cookie = await withCodeLimit(payload, options, { userKey, method: body.method }, () =>
      runWithLockedUser(req, userKey, async (user) => {
        await passStep(req, options, { challenge, user, answer: body })
        return rememberConfirmation(req, options, session)
      }),
    )
    return Response.json({ ok: true }, { headers: { 'Set-Cookie': cookie } })
  },
})
