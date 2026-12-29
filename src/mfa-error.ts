import { APIError } from 'payload'

export type MfaErrorCode =
  | 'bad_request'
  | 'challenge_expired'
  | 'code_locked'
  | 'confirm_required'
  | 'email_failed'
  | 'invalid_code'
  | 'method_unavailable'
  | 'not_allowed'
  | 'passkey_failed'
  | 'signed_out'

export class MfaError extends APIError<{ code: MfaErrorCode }> {
  constructor(code: MfaErrorCode, message: string, status = 400) {
    super(message, status, { code }, true)
    this.name = 'MfaError'
  }
}
