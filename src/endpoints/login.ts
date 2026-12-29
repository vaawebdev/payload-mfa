import { announceStep } from '../challenges/announce-step.ts'
import { createStep } from '../challenges/create-step.ts'
import { getStatus } from '../methods/get-status.ts'
import { hasOwnMethod } from '../methods/has-own-method.ts'
import { assertNotLocked } from '../sessions/assert-not-locked.ts'
import { checkPassword, signInAgain } from '../sessions/check-password.ts'
import { runWithLockedUser } from '../sessions/run-with-locked-user.ts'
import { startSession } from '../sessions/start-session.ts'
import { toUserKey } from '../sessions/user-key.ts'
import { createEndpoint } from './create-endpoint.ts'
import { readLogin } from './request-bodies.ts'

export const login = createEndpoint({
  method: 'post',
  path: '/mfa/login',
  readBody: readLogin,
  run: async ({ req, options, body }) => {
    const checked = await checkPassword(req, body)
    const userKey = toUserKey(req.payload, checked.id)
    const result = await runWithLockedUser(req, userKey, async (user) => {
      assertNotLocked(user)
      if (user.hash !== checked.hash || user.email !== checked.email) throw signInAgain()
      const needsSecondStep = options.required || hasOwnMethod(await getStatus(req, userKey))
      return needsSecondStep
        ? createStep(req, options, { purpose: 'sign_in', user })
        : startSession(req, options, { user, passedSecondStep: false })
    })
    return result instanceof Response ? result : announceStep(req.payload, options, userKey, result)
  },
})
