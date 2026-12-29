import { MFA_CHALLENGES } from '../constants.ts'
import { privateCollection } from './private-collection.ts'

export const MfaChallenges = privateCollection(MFA_CHALLENGES, [
  { name: 'token', type: 'text', required: true, unique: true },
  { name: 'purpose', type: 'text', required: true },
  { name: 'userKey', type: 'text', index: true },
  { name: 'webauthnChallenge', type: 'text' },
  { name: 'totpSecret', type: 'text' },
  { name: 'credentialKind', type: 'text' },
  { name: 'attempts', type: 'number', required: true, defaultValue: 0 },
  { name: 'used', type: 'checkbox', required: true, defaultValue: false },
  { name: 'expiresAt', type: 'date', required: true, index: true },
])
