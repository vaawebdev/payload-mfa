import type { PayloadRequest } from 'payload'
import { MfaError } from '../mfa-error.ts'
import type { MfaOptions } from '../types.ts'

export const assertSameOrigin = (req: PayloadRequest, options: MfaOptions): void => {
  const origin = req.headers.get('origin')
  const expected = new URL(options.serverURL).origin
  if (origin && origin !== expected) {
    req.payload.logger.warn({ origin, expected }, 'mfa: refused a request, check `serverURL`')
    throw new MfaError('bad_request', 'This request came from another site.', 403)
  }
}
