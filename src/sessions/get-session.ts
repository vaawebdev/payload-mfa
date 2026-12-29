import type { PayloadRequest } from 'payload'
import { MfaError } from '../mfa-error.ts'
import type { MfaUser } from '../types.ts'
import { getSessionId } from './get-session-id.ts'

export type MfaSession = {
  userId: string
  email: string
  sessionId: string
}

export const getSession = (req: PayloadRequest): MfaSession => {
  const { user } = req
  const sessionId = user && getSessionId(user)
  if (!user || user.collection !== req.payload.config.admin.user || !sessionId) {
    throw new MfaError('signed_out', 'Sign in to the admin panel to do this.', 401)
  }
  return { userId: String(user.id), email: (user as MfaUser).email, sessionId }
}
