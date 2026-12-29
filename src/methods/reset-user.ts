import { createLocalReq, type Payload } from 'payload'
import { getUsersCollection } from '../sessions/get-users-collection.ts'
import { toUserKey } from '../sessions/user-key.ts'
import { runWithLockedUser } from '../sessions/run-with-locked-user.ts'
import { removeAllMethods } from './remove-all-methods.ts'

export const resetUser = async (payload: Payload, id: number | string): Promise<void> => {
  const req = await createLocalReq({}, payload)
  const userKey = toUserKey(payload, id)
  const { slug } = getUsersCollection(payload)
  const found = await payload.db.findOne({ collection: slug, where: { id: { equals: id } }, req })
  if (!found) throw new Error(`mfa: there is no user with the ID ${id} in "${slug}"`)

  await runWithLockedUser(req, userKey, async (user) => {
    await removeAllMethods(payload, userKey, req)
    await payload.db.updateOne({
      collection: slug,
      id,
      data: {
        ...user,
        sessions: [],
        loginAttempts: 0,
        lockUntil: null,
        resetPasswordToken: null,
        resetPasswordExpiration: null,
      },
      req,
      returning: false,
    })
  })
}
