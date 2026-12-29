import { MAX_CREDENTIALS } from '../constants.ts'
import { MfaError } from '../mfa-error.ts'
import type { MfaCredential } from '../types.ts'

export const assertCanAddCredential = (credentials: MfaCredential[]): void => {
  if (credentials.length >= MAX_CREDENTIALS) {
    throw new MfaError('method_unavailable', 'Remove a passkey or security key to add another.')
  }
}
