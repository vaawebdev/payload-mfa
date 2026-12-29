import type { Payload, PayloadRequest } from 'payload'
import { MFA_CREDENTIALS } from '../constants.ts'
import type { MfaCredential, UserKey } from '../types.ts'

export const getCredentials = async (
  payload: Payload,
  userKey: UserKey,
  req?: PayloadRequest,
): Promise<MfaCredential[]> => {
  const { docs } = await payload.db.find<MfaCredential>({
    collection: MFA_CREDENTIALS,
    where: { userKey: { equals: userKey } },
    sort: 'createdAt',
    pagination: false,
    req,
  })
  return docs
}
