import { openStep } from '../challenges/open-step.ts'
import { getStatus } from '../methods/get-status.ts'
import { hasOwnMethod } from '../methods/has-own-method.ts'
import { MfaError } from '../mfa-error.ts'
import { assertNotLocked } from '../sessions/assert-not-locked.ts'
import { getUsersCollection } from '../sessions/get-users-collection.ts'
import { openSession } from '../sessions/open-session.ts'
import { retryOnConflict } from '../sessions/retry-on-conflict.ts'
import { SecondStepRequired } from '../sessions/second-step-required.ts'
import type { MfaUser } from '../types.ts'
import { createEndpoint } from './create-endpoint.ts'
import { readLogin } from './request-bodies.ts'

const signInAgain = () => new MfaError('bad_request', 'Sign in again.')

export const login = createEndpoint({
  method: 'post',
  path: '/mfa/login',
  readBody: readLogin,
  run: async ({ req, options, body }) => {
    try {
      const collection = getUsersCollection(req.payload).slug
      await retryOnConflict(() => req.payload.login({ collection, data: body, req }))
    } catch (error) {
      if (!(error instanceof SecondStepRequired)) throw error
      const { email, hash } = error.user
      const userId = String(error.user.id)
      const needsSecondStep = options.required || hasOwnMethod(await getStatus(req.payload, userId))
      const checkUser = (user: MfaUser) => {
        assertNotLocked(user)
        if (user.hash !== hash || user.email !== email) throw signInAgain()
      }
      if (!needsSecondStep) {
        return openSession(req, options, {
          userId,
          passedSecondStep: false,
          checkUser: async (user) => {
            checkUser(user)
            const status = await getStatus(req.payload, userId, req)
            if (hasOwnMethod(status)) throw signInAgain()
          },
        })
      }
      return openStep(req, options, { purpose: 'sign_in', userId, email, checkUser })
    }
    throw signInAgain()
  },
})
