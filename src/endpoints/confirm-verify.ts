import { attemptChallenge } from '../challenges/attempt-challenge.ts'
import { finishChallenge } from '../challenges/finish-challenge.ts'
import { passStep } from '../challenges/pass-step.ts'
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
    const { userKey, email } = session
    const challenge = await attemptChallenge(payload, {
      token: body.token,
      purpose: 'confirm',
      userKey,
    })
    await passStep(payload, options, { challenge, userKey, email, answer: body })
    const cookie = await runWithLockedUser(req, userKey, async () => {
      await finishChallenge(req, challenge)
      return rememberConfirmation(req, options, session)
    })
    return Response.json({ ok: true }, { headers: { 'Set-Cookie': cookie } })
  },
})
