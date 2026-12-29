import { hkdfSync } from 'node:crypto'

export type MfaKeyLabel =
  | 'mfa:confirmation'
  | 'mfa:totp-secret'
  | 'mfa:email-code'
  | 'mfa:recovery-code'

export const deriveKey = (secret: string, label: MfaKeyLabel): Buffer =>
  Buffer.from(hkdfSync('sha256', secret, '', label, 32))
