import { randomBytes } from 'node:crypto'
import type { PayloadRequest } from 'payload'
import { CHALLENGE_TTL_MS, MFA_CHALLENGES } from '../constants.ts'
import type { MfaChallenge } from '../types.ts'

export type CreateChallengeInput = Pick<
  MfaChallenge,
  'purpose' | 'userKey' | 'webauthnChallenge' | 'credentialKind' | 'totpSecret'
>

export const createChallenge = async (
  req: PayloadRequest,
  input: CreateChallengeInput,
): Promise<string> => {
  const now = Date.now()
  const token = randomBytes(32).toString('base64url')
  const owner = input.userKey ? { equals: input.userKey } : { exists: false }
  await req.payload.db.deleteMany({
    collection: MFA_CHALLENGES,
    where: { userKey: owner, expiresAt: { less_than: new Date(now).toISOString() } },
    req,
  })
  await req.payload.db.create({
    collection: MFA_CHALLENGES,
    data: {
      ...input,
      token,
      attempts: 0,
      used: false,
      expiresAt: new Date(now + CHALLENGE_TTL_MS).toISOString(),
    },
    req,
  })
  return token
}
