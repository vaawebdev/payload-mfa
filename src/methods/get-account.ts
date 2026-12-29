import type { Payload, PayloadRequest } from 'payload'
import { MFA_ACCOUNTS } from '../constants.ts'
import type { MfaAccount, UserKey } from '../types.ts'

const findAccount = (payload: Payload, userKey: UserKey, req?: PayloadRequest) =>
  payload.db.findOne<MfaAccount>({
    collection: MFA_ACCOUNTS,
    where: { userKey: { equals: userKey } },
    req,
  })

export const getAccount = async (
  payload: Payload,
  userKey: UserKey,
  req?: PayloadRequest,
): Promise<MfaAccount> => {
  const account = await findAccount(payload, userKey, req)
  if (account) return account

  try {
    return (await payload.db.create({
      collection: MFA_ACCOUNTS,
      data: { userKey, totpLastStep: 0, failures: 0 },
      req,
    })) as MfaAccount
  } catch (error) {
    const created = await findAccount(payload, userKey, req)
    if (!created) throw error
    return created
  }
}
