import type { Payload, PayloadRequest } from 'payload'
import { MFA_CREDENTIALS } from '../constants.ts'
import type { MfaCredential } from '../types.ts'

export const getCredentials = async (
  payload: Payload,
  userId: string,
  req?: PayloadRequest,
): Promise<MfaCredential[]> => {
  const { docs } = await payload.db.find<MfaCredential>({
    collection: MFA_CREDENTIALS,
    where: { userId: { equals: userId } },
    sort: 'createdAt',
    pagination: false,
    req,
  })
  return docs
}
