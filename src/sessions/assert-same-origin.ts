import type { Payload, PayloadRequest } from 'payload'
import { MINUTE_MS } from '../constants.ts'
import { MfaError } from '../mfa-error.ts'
import type { MfaOptions } from '../types.ts'

let warnedAt = 0

const warn = (payload: Payload, origin: string, expected: string): void => {
  if (Date.now() - warnedAt < MINUTE_MS) return
  warnedAt = Date.now()
  const details = { origin: origin.slice(0, 200), expected }
  payload.logger.warn(details, 'mfa: refused a request, check `serverURL`')
}

export const assertSameOrigin = (req: PayloadRequest, options: MfaOptions): void => {
  const origin = req.headers.get('origin')
  const expected = new URL(options.serverURL).origin
  if (origin && origin !== expected) {
    warn(req.payload, origin, expected)
    throw new MfaError('bad_request', 'This request came from another site.', 403)
  }
}
