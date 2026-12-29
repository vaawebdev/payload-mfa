import type { CollectionAfterDeleteHook } from 'payload'
import { toUserKey } from '../sessions/user-key.ts'
import { removeAllMethods } from '../methods/remove-all-methods.ts'

export const removeDeletedUser: CollectionAfterDeleteHook = async ({ id, req }) => {
  await removeAllMethods(req.payload, toUserKey(req.payload, id), req)
}
