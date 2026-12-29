import type { Payload, PayloadRequest } from 'payload'
import { MFA_ACCOUNTS } from '../constants.ts'
import type { MfaAccount } from '../types.ts'

const findAccount = (payload: Payload, userId: string, req?: PayloadRequest) =>
  payload.db.findOne<MfaAccount>({
    collection: MFA_ACCOUNTS,
    where: { userId: { equals: userId } },
    req,
  })

export const getAccount = async (
  payload: Payload,
  userId: string,
  req?: PayloadRequest,
): Promise<MfaAccount> => {
  const account = await findAccount(payload, userId, req)
  if (account) return account

  try {
    return (await payload.db.create({
      collection: MFA_ACCOUNTS,
      data: { userId, totpLastStep: 0, failures: 0 },
      req,
    })) as MfaAccount
  } catch (error) {
    const created = await findAccount(payload, userId, req)
    if (!created) throw error
    return created
  }
}
