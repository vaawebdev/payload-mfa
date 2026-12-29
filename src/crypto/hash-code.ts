import { createHmac } from 'node:crypto'
import { deriveKey } from './derive-key.ts'
import type { UserKey } from '../types.ts'

export type HashCodeInput = {
  payloadSecret: string
  label: 'mfa:confirmation' | 'mfa:email-code' | 'mfa:recovery-code'
  userKey: UserKey
  email?: string
  code: string
}

export const hashCode = ({ payloadSecret, label, userKey, email, code }: HashCodeInput): string =>
  createHmac('sha256', deriveKey(payloadSecret, label))
    .update(
      [userKey, code.toLowerCase().replace(/[^a-z0-9]/g, ''), ...(email ? [email] : [])].join(':'),
    )
    .digest('base64url')
