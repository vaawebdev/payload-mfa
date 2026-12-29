import type { PayloadRequest } from 'payload'
import type { MfaUser } from '../types.ts'
import { findUser } from './find-user.ts'
import { lockUser } from './lock-user.ts'
import { runInTransaction } from './run-in-transaction.ts'

export const runWithLockedUser = <Output>(
  req: PayloadRequest,
  userId: string,
  task: (user: MfaUser) => Promise<Output>,
): Promise<Output> =>
  runInTransaction(req, async () => {
    await lockUser(req, { id: { equals: userId } })
    return task(await findUser(req.payload, userId, req))
  })
