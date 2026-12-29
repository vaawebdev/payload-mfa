import type { Payload, PayloadRequest } from 'payload'
import { MfaError } from '../mfa-error.ts'
import type { MfaUser } from '../types.ts'
import { getUsersCollection } from './get-users-collection.ts'

export const findUser = async (
  payload: Payload,
  userId: string,
  req?: PayloadRequest,
): Promise<MfaUser> => {
  const { slug, auth } = getUsersCollection(payload)
  const user = await payload.db.findOne<MfaUser>({
    collection: slug,
    where: { id: { equals: userId } },
    req,
  })
  if (!user || (auth.verify && user._verified === false)) {
    throw new MfaError('signed_out', 'This account cannot sign in.', 401)
  }
  return user
}
