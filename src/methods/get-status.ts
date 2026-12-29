import type { Payload, PayloadRequest } from 'payload'
import { MFA_RECOVERY_CODES } from '../constants.ts'
import type { MfaStatus } from '../types.ts'
import { getAccount } from './get-account.ts'
import { getCredentials } from './get-credentials.ts'

export const getStatus = async (
  payload: Payload,
  userId: string,
  req?: PayloadRequest,
): Promise<MfaStatus> => {
  const [account, credentials, recoveryCodes] = await Promise.all([
    getAccount(payload, userId, req),
    getCredentials(payload, userId, req),
    payload.db.count({
      collection: MFA_RECOVERY_CODES,
      where: { userId: { equals: userId }, used: { equals: false } },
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
