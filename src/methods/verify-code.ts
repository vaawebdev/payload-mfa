import type { Payload } from 'payload'
import { MAX_FAILURES } from '../constants.ts'
import type { MfaMethod, MfaOptions, UserKey } from '../types.ts'
import { countCodeAttempt } from './count-code-attempt.ts'
import { lockCodes } from './lock-codes.ts'
import { redeemEmailCode } from './redeem-email-code.ts'
import { redeemRecoveryCode } from './redeem-recovery-code.ts'
import { redeemTotpCode } from './redeem-totp-code.ts'
import { updateAccount } from './update-account.ts'

export type VerifyCodeInput = {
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

export const verifyCode = async (
  payload: Payload,
  options: MfaOptions,
  { userKey, email, method, code }: VerifyCodeInput,
): Promise<boolean> => {
  const { failures } = await countCodeAttempt(payload, userKey)
  if (await redeemers[method](payload, userKey, code, email)) {
    await updateAccount(payload, { userKey, data: { failures: 0, lockedUntil: null } })
    return true
  }
  if (failures >= MAX_FAILURES) await lockCodes(payload, options, { userKey, email })
  return false
}
