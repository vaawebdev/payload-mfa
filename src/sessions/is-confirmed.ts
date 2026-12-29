import type { PayloadRequest } from 'payload'
import { CONFIRMATION_TTL_MS, MFA_ACCOUNTS } from '../constants.ts'
import type { MfaAccount } from '../types.ts'
import { hashConfirmation, readConfirmationToken } from './confirmation-cookie.ts'
import type { MfaSession } from './get-session.ts'

export const isConfirmed = async (
  req: PayloadRequest,
  session: MfaSession,
  { forMs = 0 } = {},
): Promise<boolean> => {
  const token = readConfirmationToken(req)
  if (!token) return false

  const account = await req.payload.db.findOne<MfaAccount>({
    collection: MFA_ACCOUNTS,
    where: {
      userKey: { equals: session.userKey },
      confirmationHash: { equals: hashConfirmation(req, session, token) },
      confirmedAt: {
        greater_than: new Date(Date.now() + forMs - CONFIRMATION_TTL_MS).toISOString(),
      },
    },
    req,
  })
  return Boolean(account)
}
