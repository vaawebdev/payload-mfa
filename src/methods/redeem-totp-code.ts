import type { Payload } from 'payload'
import { findTotpStep } from './find-totp-step.ts'
import { getAccount } from './get-account.ts'
import { updateAccount } from './update-account.ts'

export const redeemTotpCode = async (
  payload: Payload,
  userId: string,
  code: string,
): Promise<boolean> => {
  const { totpSecret } = await getAccount(payload, userId)
  if (!totpSecret) return false

  const step = findTotpStep(payload, { encryptedSecret: totpSecret, code })
  if (step === null) return false

  const redeemed = await updateAccount(payload, {
    userId,
    data: { totpLastStep: step },
    onlyIf: { totpLastStep: { less_than: step } },
  })
  return redeemed !== null
}
