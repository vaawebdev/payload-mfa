import { createCipheriv, randomBytes } from 'node:crypto'
import { deriveKey } from './derive-key.ts'

export const encryptSecret = (payloadSecret: string, value: string): string => {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', deriveKey(payloadSecret, 'mfa:totp-secret'), iv)
  const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64url')
}
