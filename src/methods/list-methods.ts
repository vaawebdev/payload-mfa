import type { MfaMethod, MfaOptions, MfaStatus } from '../types.ts'
import { isUsableHere } from './is-usable-here.ts'

export const listMethods = (
  options: MfaOptions,
  { credentials, hasTotp, recoveryCodesLeft }: MfaStatus,
): MfaMethod[] => {
  const methods: MfaMethod[] = []
  if (credentials.some(isUsableHere(options))) methods.push('passkey')
  if (hasTotp) methods.push('totp')
  if (methods.length === 0) methods.push('email')
  if (recoveryCodesLeft > 0) methods.push('recovery')
  return methods
}
