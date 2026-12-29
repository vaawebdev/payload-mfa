import { MFA_RECOVERY_CODES } from '../constants.ts'
import { privateCollection } from './private-collection.ts'

export const MfaRecoveryCodes = privateCollection(MFA_RECOVERY_CODES, [
  { name: 'userKey', type: 'text', required: true, index: true },
  { name: 'codeHash', type: 'text', required: true, unique: true },
  { name: 'used', type: 'checkbox', required: true, defaultValue: false },
])
