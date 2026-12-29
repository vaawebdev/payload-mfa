import { announceStep } from '../challenges/announce-step.ts'
import { createStep } from '../challenges/create-step.ts'
import { getSession } from '../sessions/get-session.ts'
import { runWithLockedUser } from '../sessions/run-with-locked-user.ts'
import { createEndpoint } from './create-endpoint.ts'

export const confirmStart = createEndpoint({
  method: 'post',
  path: '/mfa/confirm',
  run: async ({ req, options }) => {
    const { userKey } = getSession(req)
    const step = await runWithLockedUser(req, userKey, (user) =>
      createStep(req, options, { purpose: 'confirm', user }),
    )
    return announceStep(req.payload, options, userKey, step)
  },
})
