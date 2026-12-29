import type { PayloadRequest } from 'payload'
import { MFA_RECOVERY_CODES } from '../constants.ts'
import { replaceRecoveryCodes } from './replace-recovery-codes.ts'

export const ensureRecoveryCodes = async (
  req: PayloadRequest,
  userId: string,
): Promise<string[] | null> => {
  const { totalDocs } = await req.payload.db.count({
    collection: MFA_RECOVERY_CODES,
    where: { userId: { equals: userId }, used: { equals: false } },
    req,
  })
  return totalDocs > 0 ? null : replaceRecoveryCodes(req, userId)
}
