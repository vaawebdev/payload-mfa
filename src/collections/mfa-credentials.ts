import { MFA_CREDENTIALS } from '../constants.ts'
import { privateCollection } from './private-collection.ts'

export const MfaCredentials = privateCollection(MFA_CREDENTIALS, [
  { name: 'userKey', type: 'text', required: true, index: true },
  { name: 'rpId', type: 'text', required: true },
  { name: 'kind', type: 'text', required: true },
  { name: 'name', type: 'text', required: true },
  { name: 'credentialId', type: 'text', required: true, unique: true },
  { name: 'publicKey', type: 'text', required: true },
  { name: 'counter', type: 'number', required: true, defaultValue: 0 },
  { name: 'transports', type: 'json', required: true },
  { name: 'createdAt', type: 'date', required: true, defaultValue: () => new Date() },
  { name: 'lastUsedAt', type: 'date' },
])
