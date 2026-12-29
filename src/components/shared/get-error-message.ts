import { MfaRequestError, UNKNOWN_ERROR_MESSAGE } from './request-mfa.ts'

const PASSKEY_MESSAGES: Record<string, string> = {
  InvalidStateError: 'This passkey or security key is already added.',
  NotAllowedError: 'The request was cancelled or timed out. Try again.',
  SecurityError: 'Passkeys do not work on this address.',
}

export const getErrorMessage = (error: unknown): string => {
  if (error instanceof MfaRequestError) return error.message
  if (error instanceof Error && PASSKEY_MESSAGES[error.name]) return PASSKEY_MESSAGES[error.name]
  return UNKNOWN_ERROR_MESSAGE
}
