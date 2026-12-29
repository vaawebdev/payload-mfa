import type { PayloadRequest } from 'payload'
import { hashCode } from '../crypto/hash-code.ts'
import { updateAccount } from './update-account.ts'
import type { UserKey } from '../types.ts'

export const redeemEmailCode = async (
  req: PayloadRequest,
  userKey: UserKey,
  code: string,
  email: string,
): Promise<boolean> => {
  const { payload } = req
  const codeHash = hashCode({
    payloadSecret: payload.secret,
    label: 'mfa:email-code',
    userKey,
    email,
    code,
  })
  const redeemed = await updateAccount(payload, {
    req,
    userKey,
    data: { emailCodeHash: null, emailCodeExpiresAt: null, emailCodeSentAt: null },
    onlyIf: {
      emailCodeHash: { equals: codeHash },
      emailCodeExpiresAt: { greater_than: new Date().toISOString() },
    },
  })
  return redeemed !== null
}
