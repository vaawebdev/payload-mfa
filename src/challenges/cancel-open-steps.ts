import type { PayloadRequest } from 'payload'
import { MFA_CHALLENGES } from '../constants.ts'

export const cancelOpenSteps = async (req: PayloadRequest, userId: string): Promise<void> => {
  await req.payload.db.deleteMany({
    collection: MFA_CHALLENGES,
    where: { userId: { equals: userId }, purpose: { in: ['sign_in', 'confirm'] } },
    req,
  })
}
