import type { PayloadRequest } from 'payload'
import type { MfaMethod, UserKey } from '../types.ts'
import { redeemEmailCode } from './redeem-email-code.ts'
import { redeemRecoveryCode } from './redeem-recovery-code.ts'
import { redeemTotpCode } from './redeem-totp-code.ts'
import { updateAccount } from './update-account.ts'

export type RedeemCodeInput = {
  userKey: UserKey
  email: string
  method: Exclude<MfaMethod, 'passkey'>
  code: string
}

const redeemers = {
  totp: redeemTotpCode,
  email: redeemEmailCode,
  recovery: redeemRecoveryCode,
}

export const redeemCode = async (
  req: PayloadRequest,
  { userKey, email, method, code }: RedeemCodeInput,
): Promise<boolean> => {
  if (!(await redeemers[method](req, userKey, code, email))) return false

  await updateAccount(req.payload, { req, userKey, data: { failures: 0, lockedUntil: null } })
  return true
}
