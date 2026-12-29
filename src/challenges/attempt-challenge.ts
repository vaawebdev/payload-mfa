import type { Payload } from 'payload'
import { CHALLENGE_MAX_ATTEMPTS, MFA_CHALLENGES } from '../constants.ts'
import { challengeExpired } from './challenge-expired.ts'
import type { MfaChallenge, MfaChallengePurpose, UserKey } from '../types.ts'

export type ChallengeRef = {
  token: string
  purpose: MfaChallengePurpose
  userKey?: UserKey
}

export const attemptChallenge = async (
  payload: Payload,
  { token, purpose, userKey }: ChallengeRef,
): Promise<MfaChallenge> => {
  const challenge = (await payload.db.updateOne({
    collection: MFA_CHALLENGES,
    where: {
      token: { equals: token },
      purpose: { equals: purpose },
      ...(userKey && { userKey: { equals: userKey } }),
      used: { equals: false },
      attempts: { less_than: CHALLENGE_MAX_ATTEMPTS },
      expiresAt: { greater_than: new Date().toISOString() },
    },
    data: { attempts: { $inc: 1 } },
    options: { atomic: true },
  })) as unknown as MfaChallenge | null
  if (!challenge) throw challengeExpired()
  return challenge
}
