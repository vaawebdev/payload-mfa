import { setTimeout as wait } from 'node:timers/promises'
import { commitTransaction, initTransaction, killTransaction, type PayloadRequest } from 'payload'
import { LOCK_RETRY_MAX_MS, LOCK_RETRY_MIN_MS, LOCK_WAIT_MS } from '../constants.ts'
import type { MfaUser } from '../types.ts'
import { findVerifiedUser } from './find-user.ts'
import { lockUser } from './lock-user.ts'

const isWriteConflict = (error: unknown): boolean =>
  error instanceof Error &&
  'errorLabels' in error &&
  Array.isArray(error.errorLabels) &&
  error.errorLabels.includes('TransientTransactionError')

const beginWithLockedUser = async (req: PayloadRequest, userId: string): Promise<boolean> => {
  if (req.transactionID) {
    await lockUser(req, { id: { equals: userId } })
    return false
  }
  const deadline = Date.now() + LOCK_WAIT_MS
  for (;;) {
    try {
      await initTransaction(req)
      await lockUser(req, { id: { equals: userId } })
      return true
    } catch (error) {
      await killTransaction(req)
      if (!isWriteConflict(error) || Date.now() > deadline) throw error
    }
    await wait(LOCK_RETRY_MIN_MS + Math.random() * (LOCK_RETRY_MAX_MS - LOCK_RETRY_MIN_MS))
  }
}

export const runWithLockedUser = async <Output>(
  req: PayloadRequest,
  userId: string,
  task: (user: MfaUser) => Promise<Output>,
  find = findVerifiedUser,
): Promise<Output> => {
  const isOwner = await beginWithLockedUser(req, userId)
  try {
    const output = await task(await find(req.payload, userId, req))
    if (isOwner) await commitTransaction(req)
    return output
  } catch (error) {
    if (isOwner) await killTransaction(req)
    throw error
  }
}
