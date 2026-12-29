import type { PayloadRequest } from 'payload'
import { MFA_RECOVERY_CODES } from '../constants.ts'
import { replaceRecoveryCodes } from './replace-recovery-codes.ts'
import type { UserKey } from '../types.ts'

export const ensureRecoveryCodes = async (
  req: PayloadRequest,
  userKey: UserKey,
): Promise<string[] | null> => {
  const { totalDocs } = await req.payload.db.count({
    collection: MFA_RECOVERY_CODES,
    where: { userKey: { equals: userKey }, used: { equals: false } },
    req,
  })
  return totalDocs > 0 ? null : replaceRecoveryCodes(req, userKey)
}
