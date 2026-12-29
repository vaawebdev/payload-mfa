import { createLocalReq, type Payload } from 'payload'
import { findUser } from '../sessions/find-user.ts'
import { getUsersCollection } from '../sessions/get-users-collection.ts'
import { runWithLockedUser } from '../sessions/run-with-locked-user.ts'
import { removeAllMethods } from './remove-all-methods.ts'

export const resetUser = async (payload: Payload, id: number | string): Promise<void> => {
  const req = await createLocalReq({}, payload)
  await runWithLockedUser(
    req,
    String(id),
    async (user) => {
      await removeAllMethods(payload, String(id), req)
      await payload.db.updateOne({
        collection: getUsersCollection(payload).slug,
        id,
        data: { ...user, sessions: [], resetPasswordToken: null, resetPasswordExpiration: null },
        req,
        returning: false,
      })
    },
    findUser,
  )
}
