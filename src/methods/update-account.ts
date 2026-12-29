import type { Payload, PayloadRequest, Where } from 'payload'
import { MFA_ACCOUNTS } from '../constants.ts'
import type { MfaAccount } from '../types.ts'

export type UpdateAccountInput = {
  userId: string
  data: Record<string, unknown>
  onlyIf?: Where
  req?: PayloadRequest
}

export const updateAccount = async (
  payload: Payload,
  { userId, data, onlyIf, req }: UpdateAccountInput,
): Promise<MfaAccount | null> => {
  const ofUser: Where = { userId: { equals: userId } }
  return payload.db.updateOne({
    collection: MFA_ACCOUNTS,
    where: onlyIf ? { and: [ofUser, onlyIf] } : ofUser,
    data,
    options: { atomic: true },
    req,
  })
}
