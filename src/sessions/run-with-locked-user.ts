import { commitTransaction, initTransaction, killTransaction, type PayloadRequest } from 'payload'
import type { MfaUser } from '../types.ts'
import { findVerifiedUser } from './find-user.ts'
import { lockAccount } from './lock-account.ts'
import { lockUser } from './lock-user.ts'
import { retryOnConflict } from './retry-on-conflict.ts'

const lockRows = async (req: PayloadRequest, userId: string): Promise<void> => {
  await lockUser(req, { id: { equals: userId } })
  await lockAccount(req, userId)
}

const beginWithLockedRows = async (req: PayloadRequest, userId: string): Promise<void> => {
  try {
    await initTransaction(req)
    await lockRows(req, userId)
  } catch (error) {
    await killTransaction(req)
    throw error
  }
}

export const runWithLockedUser = async <Output>(
  req: PayloadRequest,
  userId: string,
  task: (user: MfaUser) => Promise<Output>,
  find = findVerifiedUser,
): Promise<Output> => {
  const isOwner = !req.transactionID
  if (isOwner) await retryOnConflict(() => beginWithLockedRows(req, userId))
  else await lockRows(req, userId)
  try {
    const output = await task(await find(req.payload, userId, req))
    if (isOwner) await commitTransaction(req)
    return output
  } catch (error) {
    if (isOwner) await killTransaction(req)
    throw error
  }
}
