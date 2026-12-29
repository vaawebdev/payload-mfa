import type { Payload, PayloadRequest } from 'payload'
import { MfaError } from '../mfa-error.ts'
import type { MfaUser } from '../types.ts'
import { getUsersCollection } from './get-users-collection.ts'

export const findUser = async (
  payload: Payload,
  userId: string,
  req?: PayloadRequest,
): Promise<MfaUser> => {
  const { slug } = getUsersCollection(payload)
  const user = await payload.db.findOne<MfaUser>({
    collection: slug,
    where: { id: { equals: userId } },
    req,
  })
  if (!user) throw new MfaError('signed_out', 'This account cannot sign in.', 401)
  return user
}

export const findVerifiedUser: typeof findUser = async (payload, userId, req) => {
  const user = await findUser(payload, userId, req)
  if (getUsersCollection(payload).auth.verify && user._verified === false) {
    throw new MfaError('signed_out', 'This account cannot sign in.', 401)
  }
  return user
}
