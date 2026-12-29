import { commitTransaction, initTransaction, killTransaction, type PayloadRequest } from 'payload'
import type { MfaUser, UserKey } from '../types.ts'
import { findVerifiedUser } from './find-user.ts'
import { lockAccount } from './lock-account.ts'
import { lockUser } from './lock-user.ts'
import { readUserId } from './user-key.ts'
import { retryOnConflict } from './retry-on-conflict.ts'

const lockRows = async (req: PayloadRequest, userKey: UserKey): Promise<void> => {
  await lockUser(req, { id: { equals: readUserId(req.payload, userKey) } })
  await lockAccount(req, userKey)
}

export const runWithLockedUser = async <Output>(
  req: PayloadRequest,
  userKey: UserKey,
  task: (user: MfaUser) => Promise<Output>,
  find = findVerifiedUser,
): Promise<Output> => {
  const runLocked = async () => {
    await lockRows(req, userKey)
    return task(await find(req.payload, userKey, req))
  }
  if (req.transactionID) return runLocked()

  const { user } = req
  return retryOnConflict(async () => {
    req.user = user
    try {
      await initTransaction(req)
      const output = await runLocked()
      await commitTransaction(req)
      return output
    } catch (error) {
      await killTransaction(req)
      throw error
    }
  })
}
