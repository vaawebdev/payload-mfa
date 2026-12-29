import { MFA_ACCOUNTS } from '../constants.ts'
import { privateCollection } from './private-collection.ts'

export const MfaAccounts = privateCollection(MFA_ACCOUNTS, [
  { name: 'userKey', type: 'text', required: true, unique: true },
  { name: 'totpSecret', type: 'text' },
  { name: 'totpPendingSecret', type: 'text' },
  { name: 'totpLastStep', type: 'number', required: true, defaultValue: 0 },
  { name: 'emailCodeHash', type: 'text' },
  { name: 'emailCodeExpiresAt', type: 'date' },
  { name: 'emailCodeSentAt', type: 'date' },
  { name: 'failures', type: 'number', required: true, defaultValue: 0 },
  { name: 'lockedUntil', type: 'date' },
  { name: 'confirmationHash', type: 'text' },
  { name: 'confirmedAt', type: 'date' },
])
