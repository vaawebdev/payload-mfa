import type { Payload } from 'payload'
import { LOCK_MS, MAX_FAILURES } from '../constants.ts'
import { MfaError } from '../mfa-error.ts'
import type { MfaAccount, UserKey } from '../types.ts'
import { getAccount } from './get-account.ts'
import { updateAccount } from './update-account.ts'

const locked = () =>
  new MfaError('code_locked', 'Too many wrong codes. Codes work again within an hour.', 429)

export const countCodeAttempt = async (payload: Payload, userKey: UserKey): Promise<MfaAccount> => {
  const now = new Date()
  await getAccount(payload, userKey)
  const account = await updateAccount(payload, {
    userKey,
    data: { failures: { $inc: 1 } },
    onlyIf: {
      or: [{ lockedUntil: { exists: false } }, { lockedUntil: { less_than: now.toISOString() } }],
    },
  })
  if (!account) throw locked()
  if (account.failures > MAX_FAILURES) {
    const lockedUntil = new Date(now.getTime() + LOCK_MS).toISOString()
    await updateAccount(payload, { userKey, data: { failures: 0, lockedUntil } })
    throw locked()
  }
  return account
}
