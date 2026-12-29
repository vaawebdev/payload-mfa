import type { PayloadRequest } from 'payload'
import { findTotpStep } from './find-totp-step.ts'
import { findAccount } from './find-account.ts'
import { updateAccount } from './update-account.ts'
import type { UserKey } from '../types.ts'

export const redeemTotpCode = async (
  req: PayloadRequest,
  userKey: UserKey,
  code: string,
): Promise<boolean> => {
  const { payload } = req
  const account = await findAccount(payload, userKey, req)
  if (!account?.totpSecret) return false

  const step = findTotpStep(payload, { encryptedSecret: account.totpSecret, code })
  if (step === null) return false

  const redeemed = await updateAccount(payload, {
    req,
    userKey,
    data: { totpLastStep: step },
    onlyIf: { totpLastStep: { less_than: step } },
  })
  return redeemed !== null
}
