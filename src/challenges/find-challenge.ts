import type { Payload } from 'payload'
import { CHALLENGE_MAX_ATTEMPTS, MFA_CHALLENGES } from '../constants.ts'
import { challengeExpired } from './challenge-expired.ts'
import type { MfaChallenge } from '../types.ts'

export const findChallenge = async (payload: Payload, token: string): Promise<MfaChallenge> => {
  const challenge = await payload.db.findOne<MfaChallenge>({
    collection: MFA_CHALLENGES,
    where: {
      token: { equals: token },
      used: { equals: false },
      attempts: { less_than: CHALLENGE_MAX_ATTEMPTS },
      expiresAt: { greater_than: new Date().toISOString() },
    },
  })
  if (!challenge) throw challengeExpired()
  return challenge
}
