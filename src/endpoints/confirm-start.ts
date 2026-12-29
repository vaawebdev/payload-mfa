import { openStep } from '../challenges/open-step.ts'
import { getSession } from '../sessions/get-session.ts'
import { createEndpoint } from './create-endpoint.ts'

export const confirmStart = createEndpoint({
  method: 'post',
  path: '/mfa/confirm',
  run: async ({ req, options }) => {
    const { userKey, email } = getSession(req)
    return openStep(req, options, { purpose: 'confirm', userKey, email })
  },
})
