import type { Payload } from 'payload'
import { LOCK_MS } from '../constants.ts'
import { getUsersCollection } from '../sessions/get-users-collection.ts'
import { readUserId } from '../sessions/user-key.ts'
import type { MfaOptions, MfaUser, UserKey } from '../types.ts'
import { notLocked } from './not-locked.ts'
import { sendNotice } from './send-notice.ts'
import { updateAccount } from './update-account.ts'

export const lockCodes = async (
  payload: Payload,
  options: MfaOptions,
  userKey: UserKey,
): Promise<void> => {
  const locked = await updateAccount(payload, {
    userKey,
    data: { failures: 0, lockedUntil: new Date(Date.now() + LOCK_MS).toISOString() },
    onlyIf: notLocked(),
  })
  if (!locked) return

  const user = await payload.db.findOne<MfaUser>({
    collection: getUsersCollection(payload).slug,
    where: { id: { equals: readUserId(payload, userKey) } },
  })
  if (!user) return
  await sendNotice(payload, options, {
    email: user.email,
    title: 'Security codes are locked for an hour',
    message: 'Someone entered 10 wrong codes for your account.',
  })
}
