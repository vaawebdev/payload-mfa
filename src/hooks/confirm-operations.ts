import type { CollectionBeforeOperationHook } from 'payload'
import { requireConfirmation } from '../sessions/require-confirmation.ts'
import type { MfaOptions } from '../types.ts'

export const confirmOperations =
  (options: MfaOptions, operations: string[]): CollectionBeforeOperationHook =>
  async ({ operation, req }) => {
    if (req.user && operations.includes(operation)) await requireConfirmation(req, options)
  }
