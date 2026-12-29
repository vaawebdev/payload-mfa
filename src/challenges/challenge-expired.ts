import { MfaError } from '../mfa-error.ts'

export const challengeExpired = () =>
  new MfaError('challenge_expired', 'This expired or had too many wrong tries. Start again.')
