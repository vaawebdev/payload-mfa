import type { Payload, PayloadRequest } from 'payload'
import { MfaError } from '../mfa-error.ts'
import type { MfaUser, UserKey } from '../types.ts'
import { readUserId } from './user-key.ts'
import { getUsersCollection } from './get-users-collection.ts'

export const findUser = async (
  payload: Payload,
  userKey: UserKey,
  req?: PayloadRequest,
): Promise<MfaUser> => {
  const { slug } = getUsersCollection(payload)
  const user = await payload.db.findOne<MfaUser>({
    collection: slug,
    where: { id: { equals: readUserId(payload, userKey) } },
    req,
  })
  if (!user) throw new MfaError('signed_out', 'This account cannot sign in.', 401)
  return user
}

export const findVerifiedUser: typeof findUser = async (payload, userKey, req) => {
  const user = await findUser(payload, userKey, req)
  if (getUsersCollection(payload).auth.verify && user._verified === false) {
    throw new MfaError('signed_out', 'This account cannot sign in.', 401)
  }
  return user
}
