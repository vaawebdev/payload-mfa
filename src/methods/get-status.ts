import type { PayloadRequest } from 'payload'
import { MFA_RECOVERY_CODES } from '../constants.ts'
import type { MfaStatus, UserKey } from '../types.ts'
import { findAccount } from './find-account.ts'
import { getCredentials } from './get-credentials.ts'

export const getStatus = async (req: PayloadRequest, userKey: UserKey): Promise<MfaStatus> => {
  const [account, credentials, recoveryCodes] = await Promise.all([
    findAccount(req.payload, userKey, req),
    getCredentials(req, userKey),
    req.payload.db.count({
      collection: MFA_RECOVERY_CODES,
      where: { userKey: { equals: userKey }, used: { equals: false } },
      req,
    }),
  ])
  return {
    credentials: credentials.map(({ id, rpId, kind, name, createdAt, lastUsedAt }) => ({
      id,
      rpId,
      kind,
      name,
      createdAt,
      lastUsedAt,
    })),
    hasTotp: Boolean(account?.totpSecret),
    recoveryCodesLeft: recoveryCodes.totalDocs,
  }
}
