import type { CollectionBeforeOperationHook } from 'payload'
import { lockUser } from '../sessions/lock-user.ts'

export const lockBeforeSaving: CollectionBeforeOperationHook = async ({
  args,
  operation,
  overrideAccess,
  req,
}) => {
  const { id, data } = args as { id?: number | string; data?: { token?: unknown } }
  if (operation === 'refresh' && req.user) await lockUser(req, { id: { equals: req.user.id } })
  const isAllowed = overrideAccess || req.user
  if (operation === 'update' && isAllowed && id !== undefined)
    await lockUser(req, { id: { equals: id } })
  if (operation === 'resetPassword' && typeof data?.token === 'string') {
    await lockUser(req, { resetPasswordToken: { equals: data.token } })
  }
}
