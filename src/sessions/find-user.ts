import type { PayloadRequest } from 'payload'
import { MfaError } from '../mfa-error.ts'
import type { MfaUser, UserKey } from '../types.ts'
import { getUsersCollection } from './get-users-collection.ts'
import { readUserId } from './user-key.ts'

export const cannotSignIn = () => new MfaError('signed_out', 'This account cannot sign in.', 401)

export const findUser = async (req: PayloadRequest, userKey: UserKey): Promise<MfaUser> => {
  const { payload } = req
  const user = await payload.db.findOne<MfaUser>({
    collection: getUsersCollection(payload).slug,
    where: { id: { equals: readUserId(payload, userKey) } },
    req,
  })
  if (!user) throw cannotSignIn()
  return user
}
