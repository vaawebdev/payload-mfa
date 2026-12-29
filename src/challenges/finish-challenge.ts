import type { PayloadRequest } from 'payload'
import { MFA_CHALLENGES } from '../constants.ts'
import { challengeExpired } from './challenge-expired.ts'
import type { MfaChallenge } from '../types.ts'

export const finishChallenge = async (
  req: PayloadRequest,
  { id }: Pick<MfaChallenge, 'id'>,
): Promise<void> => {
  const finished = await req.payload.db.updateOne({
    collection: MFA_CHALLENGES,
    where: { id: { equals: id }, used: { equals: false } },
    data: { used: true },
    options: { atomic: true },
    req,
  })
  if (!finished) throw challengeExpired()
}
