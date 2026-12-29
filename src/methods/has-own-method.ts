import type { MfaStatus } from '../types.ts'

export const hasOwnMethod = ({ credentials, hasTotp }: MfaStatus): boolean =>
  hasTotp || credentials.length > 0
