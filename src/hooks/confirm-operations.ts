import type { CollectionBeforeOperationHook } from 'payload'
import { RESET_LINK_FIELDS, SIGNING_IN_CONTEXT } from '../constants.ts'
import { requireConfirmation } from '../sessions/require-confirmation.ts'
import type { MfaOptions } from '../types.ts'

const isSavingResetLink = (args: object): boolean => {
  const fields = Object.keys(('data' in args && args.data) || {})
  return fields.length > 0 && fields.every((name) => RESET_LINK_FIELDS.includes(name))
}

export const confirmOperations =
  (options: MfaOptions, operations: string[]): CollectionBeforeOperationHook =>
  async ({ args, operation, overrideAccess, req }) => {
    if (!req.user || !operations.includes(operation)) return
    if (overrideAccess && (req.context[SIGNING_IN_CONTEXT] || isSavingResetLink(args))) return
    await requireConfirmation(req, options)
  }
