import type { PayloadRequest } from 'payload'
import { CHANGE_AND_UNDO, MFA_ACCOUNTS } from '../constants.ts'
import { updateAccount } from '../methods/update-account.ts'
import type { UserKey } from '../types.ts'

export const lockAccount = async (req: PayloadRequest, userKey: UserKey): Promise<void> => {
  const { payload } = req
  for (const $inc of CHANGE_AND_UNDO) {
    const account = await updateAccount(payload, { req, userKey, data: { failures: { $inc } } })
    if (account) continue

    await payload.db.create({
      collection: MFA_ACCOUNTS,
      data: { userKey, totpLastStep: 0, failures: 0 },
      req,
    })
    return
  }
}
