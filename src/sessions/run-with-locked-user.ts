import { commitTransaction, initTransaction, killTransaction, type PayloadRequest } from 'payload'
import type { MfaUser, UserKey } from '../types.ts'
import { findUser } from './find-user.ts'
import { lockAccount } from './lock-account.ts'
import { lockUser } from './lock-user.ts'
import { retryOnConflict } from './retry-on-conflict.ts'
import { readUserId } from './user-key.ts'

export const runWithLockedUser = <Output>(
  req: PayloadRequest,
  userKey: UserKey,
  task: (user: MfaUser) => Promise<Output>,
): Promise<Output> => {
  const signedInUser = req.user
  return retryOnConflict(async () => {
    req.user = signedInUser
    try {
      await initTransaction(req)
      await lockUser(req, { id: { equals: readUserId(req.payload, userKey) } })
      const user = await findUser(req, userKey)
      await lockAccount(req, userKey)
      const output = await task(user)
      await commitTransaction(req)
      return output
    } catch (error) {
      await killTransaction(req)
      throw error
    }
  })
}
