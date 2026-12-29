import type { Payload } from 'payload'
import { CHALLENGE_TTL_MS, MFA_CHALLENGES } from '../constants.ts'
import type { MfaChallenge } from '../types.ts'

export const extendChallenge = async (payload: Payload, { id }: MfaChallenge): Promise<void> => {
  await payload.db.updateOne({
    collection: MFA_CHALLENGES,
    id,
    data: { expiresAt: new Date(Date.now() + CHALLENGE_TTL_MS).toISOString() },
    returning: false,
  })
}
