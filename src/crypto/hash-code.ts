import { createHmac } from 'node:crypto'
import { deriveKey } from './derive-key.ts'

export type HashCodeInput = {
  payloadSecret: string
  label: 'mfa:confirmation' | 'mfa:email-code' | 'mfa:recovery-code'
  userId: string
  code: string
}

export const hashCode = ({ payloadSecret, label, userId, code }: HashCodeInput): string =>
  createHmac('sha256', deriveKey(payloadSecret, label))
    .update(`${userId}:${code.toLowerCase().replace(/[^a-z0-9]/g, '')}`)
    .digest('base64url')
