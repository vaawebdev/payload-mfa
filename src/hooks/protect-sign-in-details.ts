import type { CollectionBeforeChangeHook } from 'payload'
import { cancelPendingSteps } from '../challenges/cancel-pending-steps.ts'
import { SIGN_IN_FIELDS } from '../constants.ts'
import { lockUser } from '../sessions/lock-user.ts'
import { requireConfirmation } from '../sessions/require-confirmation.ts'
import type { MfaOptions } from '../types.ts'

export const protectSignInDetails =
  (options: MfaOptions): CollectionBeforeChangeHook =>
  async ({ data, operation, originalDoc, req }) => {
    if (operation !== 'update') return data

    const isChanged = (name: string) =>
      data[name] !== undefined && (data[name] || null) !== (originalDoc?.[name] || null)
    const hasNewApiKey = data.apiKey !== undefined
    if (!hasNewApiKey && !SIGN_IN_FIELDS.some(isChanged)) return data

    await lockUser(req, { id: { equals: originalDoc?.id } })
    if (req.user) await requireConfirmation(req, options)
    await cancelPendingSteps(req, String(originalDoc?.id))
    return { ...data, resetPasswordToken: null, resetPasswordExpiration: null }
  }
