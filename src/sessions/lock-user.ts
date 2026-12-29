import type { PayloadRequest, Where } from 'payload'
import { CHANGE_AND_UNDO } from '../constants.ts'
import { getUsersCollection } from './get-users-collection.ts'

export const lockUser = async (req: PayloadRequest, where: Where): Promise<void> => {
  for (const $inc of CHANGE_AND_UNDO) {
    await req.payload.db.updateOne({
      collection: getUsersCollection(req.payload).slug,
      where,
      data: { loginAttempts: { $inc }, updatedAt: null },
      options: { atomic: true },
      req,
      returning: false,
    })
  }
}
