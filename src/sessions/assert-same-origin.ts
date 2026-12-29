import type { PayloadRequest } from 'payload'
import { MfaError } from '../mfa-error.ts'
import type { MfaOptions } from '../types.ts'

export const assertSameOrigin = (req: PayloadRequest, options: MfaOptions): void => {
  const origin = req.headers.get('origin')
  if (origin && origin !== new URL(options.serverURL).origin) {
    throw new MfaError('bad_request', 'This request came from another site.', 403)
  }
}
