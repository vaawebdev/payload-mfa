import { randomBytes } from 'node:crypto'
import type { PayloadRequest } from 'payload'
import { updateAccount } from '../methods/update-account.ts'
import type { MfaOptions } from '../types.ts'
import { createConfirmationCookie, hashConfirmation } from './confirmation-cookie.ts'
import type { MfaSession } from './get-session.ts'

export const rememberConfirmation = async (
  req: PayloadRequest,
  options: MfaOptions,
  session: Pick<MfaSession, 'userKey' | 'sessionId'>,
): Promise<string> => {
  const token = randomBytes(32).toString('hex')
  await updateAccount(req.payload, {
    req,
    userKey: session.userKey,
    data: {
      confirmationHash: hashConfirmation(req, session, token),
      confirmedAt: new Date().toISOString(),
    },
  })
  return createConfirmationCookie(req, {
    token,
    isSecure: options.serverURL.startsWith('https:'),
  })
}
