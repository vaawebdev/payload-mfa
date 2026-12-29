import type { PayloadRequest } from 'payload'
import { MFA_CREDENTIALS } from '../constants.ts'
import type { MfaCredential, UserKey } from '../types.ts'

export const getCredentials = async (
  req: PayloadRequest,
  userKey: UserKey,
): Promise<MfaCredential[]> => {
  const { docs } = await req.payload.db.find<MfaCredential>({
    collection: MFA_CREDENTIALS,
    where: { userKey: { equals: userKey } },
    sort: 'createdAt',
    pagination: false,
    req,
  })
  return docs
}
