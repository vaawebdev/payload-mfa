import type { CollectionBeforeOperationHook } from 'payload'
import { SIGNING_IN_CONTEXT } from '../constants.ts'
import { requireConfirmation } from '../sessions/require-confirmation.ts'
import type { MfaOptions } from '../types.ts'

export const confirmOperations =
  (options: MfaOptions, operations: string[]): CollectionBeforeOperationHook =>
  async ({ operation, overrideAccess, req }) => {
    const isSignInHook = overrideAccess && req.context[SIGNING_IN_CONTEXT]
    if (!req.user || !operations.includes(operation) || isSignInHook) return
    await requireConfirmation(req, options)
  }
