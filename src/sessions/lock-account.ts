import type { PayloadRequest } from 'payload'
import { CHANGE_AND_UNDO } from '../constants.ts'
import { updateAccount } from '../methods/update-account.ts'
import type { UserKey } from '../types.ts'

export const lockAccount = async (req: PayloadRequest, userKey: UserKey): Promise<void> => {
  for (const $inc of CHANGE_AND_UNDO) {
    await updateAccount(req.payload, { req, userKey, data: { failures: { $inc } } })
  }
}
