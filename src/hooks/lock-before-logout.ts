import type { CollectionAfterLogoutHook } from 'payload'
import { lockUser } from '../sessions/lock-user.ts'

export const lockBeforeLogout: CollectionAfterLogoutHook = async ({ req }) => {
  if (req.user) await lockUser(req, { id: { equals: req.user.id } })
}
