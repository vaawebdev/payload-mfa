import type { Payload, PayloadRequest, Where } from 'payload'
import { MFA_ACCOUNTS } from '../constants.ts'
import type { MfaAccount, UserKey } from '../types.ts'

export type UpdateAccountInput = {
  userKey: UserKey
  data: Record<string, unknown>
  onlyIf?: Where
  req?: PayloadRequest
}

export const updateAccount = async (
  payload: Payload,
  { userKey, data, onlyIf, req }: UpdateAccountInput,
): Promise<MfaAccount | null> => {
  const ofUser: Where = { userKey: { equals: userKey } }
  const account = await payload.db.updateOne({
    collection: MFA_ACCOUNTS,
    where: onlyIf ? { and: [ofUser, onlyIf] } : ofUser,
    data,
    options: { atomic: true },
    req,
  })
  return account as unknown as MfaAccount | null
}
