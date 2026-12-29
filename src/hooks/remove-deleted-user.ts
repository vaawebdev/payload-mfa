import type { CollectionAfterDeleteHook } from 'payload'
import { removeAllMethods } from '../methods/remove-all-methods.ts'

export const removeDeletedUser: CollectionAfterDeleteHook = async ({ id, req }) => {
  await removeAllMethods(req.payload, String(id), req)
}
