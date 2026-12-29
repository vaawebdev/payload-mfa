import type { PayloadRequest } from 'payload'
import { MFA_CHALLENGES } from '../constants.ts'
import type { UserKey } from '../types.ts'

export const cancelOpenSteps = async (req: PayloadRequest, userKey: UserKey): Promise<void> => {
  await req.payload.db.deleteMany({
    collection: MFA_CHALLENGES,
    where: { userKey: { equals: userKey }, purpose: { in: ['sign_in', 'confirm'] } },
    req,
  })
}
