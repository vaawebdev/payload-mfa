import type { Payload } from 'payload'
import { hashCode } from '../crypto/hash-code.ts'
import { updateAccount } from './update-account.ts'

export const redeemEmailCode = async (
  payload: Payload,
  userId: string,
  code: string,
  email: string,
): Promise<boolean> => {
  const codeHash = hashCode({
    payloadSecret: payload.secret,
    label: 'mfa:email-code',
    userId,
    email,
    code,
  })
  const redeemed = await updateAccount(payload, {
    userId,
    data: { emailCodeHash: null, emailCodeExpiresAt: null, emailCodeSentAt: null },
    onlyIf: {
      emailCodeHash: { equals: codeHash },
      emailCodeExpiresAt: { greater_than: new Date().toISOString() },
    },
  })
  return redeemed !== null
}
