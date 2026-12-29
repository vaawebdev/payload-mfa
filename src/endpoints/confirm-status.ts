import { MINUTE_MS } from '../constants.ts'
import { getSession } from '../sessions/get-session.ts'
import { isConfirmed } from '../sessions/is-confirmed.ts'
import { createEndpoint } from './create-endpoint.ts'

export const confirmStatus = createEndpoint({
  method: 'post',
  path: '/mfa/confirm/status',
  run: async ({ req }) => ({
    isConfirmed: await isConfirmed(req, getSession(req), { forMs: MINUTE_MS }),
  }),
})
