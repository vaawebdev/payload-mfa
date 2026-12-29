import type { PayloadRequest } from 'payload'
import { MfaError } from '../mfa-error.ts'
import type { MfaOptions } from '../types.ts'
import { assertSameOrigin } from './assert-same-origin.ts'
import { getSession, type MfaSession } from './get-session.ts'
import { isConfirmed } from './is-confirmed.ts'

export const requireConfirmation = async (
  req: PayloadRequest,
  options: MfaOptions,
): Promise<MfaSession> => {
  assertSameOrigin(req, options)
  const session = getSession(req)
  if (!(await isConfirmed(req, session))) {
    throw new MfaError('confirm_required', 'Confirm it is you in the admin panel first.', 403)
  }
  return session
}
