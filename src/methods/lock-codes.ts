import type { Payload } from 'payload'
import { LOCK_MS } from '../constants.ts'
import type { MfaOptions } from '../types.ts'
import { sendNotice } from './send-notice.ts'
import { updateAccount } from './update-account.ts'

export type LockCodesInput = {
  userId: string
  email: string
}

export const lockCodes = async (
  payload: Payload,
  options: MfaOptions,
  { userId, email }: LockCodesInput,
): Promise<void> => {
  await updateAccount(payload, {
    userId,
    data: { failures: 0, lockedUntil: new Date(Date.now() + LOCK_MS).toISOString() },
  })
  await sendNotice(payload, options, {
    email,
    title: 'Security codes are locked for an hour',
    message: 'Someone entered 10 wrong codes for your account.',
  })
}
