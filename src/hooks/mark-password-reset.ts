import type { CollectionBeforeOperationHook } from 'payload'
import { PASSWORD_RESET_CONTEXT } from '../constants.ts'

export const markPasswordReset: CollectionBeforeOperationHook = ({ operation, req }) => {
  if (operation === 'resetPassword') req.context[PASSWORD_RESET_CONTEXT] = true
  if (operation === 'login') req.context[PASSWORD_RESET_CONTEXT] = false
}
