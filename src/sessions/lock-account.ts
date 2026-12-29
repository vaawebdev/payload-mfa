import type { PayloadRequest } from 'payload'
import { CHANGE_AND_UNDO } from '../constants.ts'
import { updateAccount } from '../methods/update-account.ts'

export const lockAccount = async (req: PayloadRequest, userId: string): Promise<void> => {
  for (const $inc of CHANGE_AND_UNDO) {
    await updateAccount(req.payload, { req, userId, data: { failures: { $inc } } })
  }
}
