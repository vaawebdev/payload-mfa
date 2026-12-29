import type { Payload } from 'payload'
import { MAX_FAILURES } from '../constants.ts'
import { MfaError } from '../mfa-error.ts'
import type { MfaAccount, MfaOptions, UserKey } from '../types.ts'
import { lockCodes } from './lock-codes.ts'
import { notLocked } from './not-locked.ts'
import { updateAccount } from './update-account.ts'

const locked = () =>
  new MfaError('code_locked', 'Too many wrong codes. Codes work again within an hour.', 429)

export const countCodeAttempt = async (
  payload: Payload,
  options: MfaOptions,
  userKey: UserKey,
): Promise<MfaAccount> => {
  const account = await updateAccount(payload, {
    userKey,
    data: { failures: { $inc: 1 } },
    onlyIf: notLocked(),
  })
  if (!account) throw locked()
  if (account.failures > MAX_FAILURES) {
    await lockCodes(payload, options, userKey)
    throw locked()
  }
  return account
}
