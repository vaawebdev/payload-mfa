import { createDecipheriv } from 'node:crypto'
import { deriveKey } from './derive-key.ts'

export const decryptSecret = (payloadSecret: string, value: string): string => {
  const bytes = Buffer.from(value, 'base64url')
  const key = deriveKey(payloadSecret, 'mfa:totp-secret')
  const decipher = createDecipheriv('aes-256-gcm', key, bytes.subarray(0, 12), {
    authTagLength: 16,
  })
  decipher.setAuthTag(bytes.subarray(12, 28))
  return Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString('utf8')
}
