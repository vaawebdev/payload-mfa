import type { Payload, PayloadRequest } from 'payload'
import { MFA_ACCOUNTS } from '../constants.ts'
import type { MfaAccount, UserKey } from '../types.ts'

export const findAccount = (
  payload: Payload,
  userKey: UserKey,
  req?: PayloadRequest,
): Promise<MfaAccount | null> =>
  payload.db.findOne<MfaAccount>({
    collection: MFA_ACCOUNTS,
    where: { userKey: { equals: userKey } },
    req,
  })
