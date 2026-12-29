import type { Payload } from 'payload'
import { hashCode } from '../crypto/hash-code.ts'
import { MFA_RECOVERY_CODES } from '../constants.ts'

export const redeemRecoveryCode = async (
  payload: Payload,
  userId: string,
  code: string,
): Promise<boolean> => {
  const codeHash = hashCode({
    payloadSecret: payload.secret,
    label: 'mfa:recovery-code',
    userId,
    code,
  })
  const redeemed = await payload.db.updateOne({
    collection: MFA_RECOVERY_CODES,
    where: {
      userId: { equals: userId },
      codeHash: { equals: codeHash },
      used: { equals: false },
    },
    data: { used: true },
    options: { atomic: true },
  })
  return redeemed !== null
}
