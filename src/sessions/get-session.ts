import type { PayloadRequest } from 'payload'
import { MfaError } from '../mfa-error.ts'
import type { MfaUser, UserKey } from '../types.ts'
import { toUserKey } from './user-key.ts'
import { getSessionId } from './get-session-id.ts'

export type MfaSession = {
  userKey: UserKey
  email: string
  sessionId: string
}

export const getSession = (req: PayloadRequest): MfaSession => {
  const { user } = req
  const sessionId = user && getSessionId(user)
  if (!user || user.collection !== req.payload.config.admin.user || !sessionId) {
    throw new MfaError('signed_out', 'Sign in to the admin panel to do this.', 401)
  }
  return { userKey: toUserKey(req.payload, user.id), email: (user as MfaUser).email, sessionId }
}
