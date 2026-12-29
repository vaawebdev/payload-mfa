import { browserSupportsWebAuthn } from '@simplewebauthn/browser'
import { MfaRequestError, UNKNOWN_ERROR_MESSAGE } from './request-mfa.ts'

const PASSKEY_MESSAGES: Record<string, string> = {
  InvalidStateError:
    'This passkey or security key is already added. Reload the page if you do not see it.',
  NotAllowedError: 'The request was cancelled or timed out. Try again.',
  SecurityError: 'Passkeys do not work on this address.',
}

export const getErrorMessage = (error: unknown): string => {
  if (error instanceof MfaRequestError) return error.message
  if (!browserSupportsWebAuthn()) return 'This browser does not support passkeys. Use another way.'
  if (error instanceof Error && PASSKEY_MESSAGES[error.name]) return PASSKEY_MESSAGES[error.name]
  return UNKNOWN_ERROR_MESSAGE
}
