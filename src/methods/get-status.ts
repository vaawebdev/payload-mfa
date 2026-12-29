import type { Payload, PayloadRequest } from 'payload'
import { MFA_RECOVERY_CODES } from '../constants.ts'
import type { MfaStatus, UserKey } from '../types.ts'
import { getAccount } from './get-account.ts'
import { getCredentials } from './get-credentials.ts'

export const getStatus = async (
  payload: Payload,
  userKey: UserKey,
  req?: PayloadRequest,
): Promise<MfaStatus> => {
  const [account, credentials, recoveryCodes] = await Promise.all([
    getAccount(payload, userKey, req),
    getCredentials(payload, userKey, req),
    payload.db.count({
      collection: MFA_RECOVERY_CODES,
      where: { userKey: { equals: userKey }, used: { equals: false } },
      req,
    }),
  ])
  return {
    credentials: credentials.map(({ id, kind, name, createdAt, lastUsedAt }) => ({
      id,
      kind,
      name,
      createdAt,
      lastUsedAt,
    })),
    hasTotp: Boolean(account.totpSecret),
    recoveryCodesLeft: recoveryCodes.totalDocs,
  }
}
