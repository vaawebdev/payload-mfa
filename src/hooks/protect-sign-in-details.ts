import type { CollectionBeforeValidateHook } from 'payload'
import { endUnfinishedSignIns } from '../challenges/end-unfinished-sign-ins.ts'
import { SIGN_IN_FIELDS, SIGNING_IN_CONTEXT } from '../constants.ts'
import { findUser } from '../sessions/find-user.ts'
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
    const { id } = originalDoc
    const userKey = toUserKey(req.payload, id)
    const isRemovingApiKey = async () =>
      data.enableAPIKey === false &&
      originalDoc.enableAPIKey !== false &&
      Boolean((await findUser(req, userKey)).apiKey)
    const isProtected =
      data.apiKey !== undefined || SIGN_IN_FIELDS.some(isChanged) || (await isRemovingApiKey())
    if (!isProtected) return data

    await lockUser(req, { id: { equals: id } })
    if (req.user && !req.context[SIGNING_IN_CONTEXT]) await requireConfirmation(req, options)
    await endUnfinishedSignIns(req, userKey)
    return { ...data, resetPasswordToken: null, resetPasswordExpiration: null }
  }
