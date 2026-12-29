import type { PayloadRequest } from 'payload'
import { hashCode } from '../crypto/hash-code.ts'
import { MFA_RECOVERY_CODES } from '../constants.ts'
import type { UserKey } from '../types.ts'

export const redeemRecoveryCode = async (
  req: PayloadRequest,
  userKey: UserKey,
  code: string,
): Promise<boolean> => {
  const { payload } = req
  const codeHash = hashCode({
    payloadSecret: payload.secret,
    label: 'mfa:recovery-code',
    userKey,
    code,
  })
  const redeemed = await payload.db.updateOne({
    collection: MFA_RECOVERY_CODES,
    where: {
      userKey: { equals: userKey },
      codeHash: { equals: codeHash },
      used: { equals: false },
    },
    data: { used: true },
    options: { atomic: true },
    req,
  })
  return redeemed !== null
}
