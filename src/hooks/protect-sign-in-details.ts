import type { CollectionBeforeValidateHook } from 'payload'
import { endUnfinishedSignIns } from '../challenges/end-unfinished-sign-ins.ts'
import { SIGN_IN_FIELDS, SIGNING_IN_CONTEXT } from '../constants.ts'
import { lockUser } from '../sessions/lock-user.ts'
import { toUserKey } from '../sessions/user-key.ts'
import { requireConfirmation } from '../sessions/require-confirmation.ts'
import type { MfaOptions } from '../types.ts'

export const protectSignInDetails =
  (options: MfaOptions): CollectionBeforeValidateHook =>
  async ({ data = {}, operation, originalDoc, req }) => {
    if (operation !== 'update' || !originalDoc) return data

    const isChanged = (name: string) =>
      data[name] !== undefined && (data[name] || null) !== (originalDoc[name] || null)
    const hasNewApiKey = data.apiKey !== undefined
    if (!hasNewApiKey && !SIGN_IN_FIELDS.some(isChanged)) return data

    const { id } = originalDoc
    await lockUser(req, { id: { equals: id } })
    if (req.user && !req.context[SIGNING_IN_CONTEXT]) await requireConfirmation(req, options)
    await endUnfinishedSignIns(req, toUserKey(req.payload, id))
    return { ...data, resetPasswordToken: null, resetPasswordExpiration: null }
  }
