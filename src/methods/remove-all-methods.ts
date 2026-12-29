import type { Payload, PayloadRequest } from 'payload'
import { MFA_ACCOUNTS, MFA_CHALLENGES, MFA_CREDENTIALS, MFA_RECOVERY_CODES } from '../constants.ts'
import type { UserKey } from '../types.ts'

export const removeAllMethods = async (
  payload: Payload,
  userKey: UserKey,
  req?: Partial<PayloadRequest>,
): Promise<void> => {
  for (const collection of [MFA_CREDENTIALS, MFA_RECOVERY_CODES, MFA_CHALLENGES, MFA_ACCOUNTS]) {
    await payload.db.deleteMany({
      collection: collection as typeof MFA_ACCOUNTS,
      where: { userKey: { equals: userKey } },
      req,
    })
  }
}
