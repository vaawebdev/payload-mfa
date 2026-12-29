import type { MfaMethod, MfaStatus } from '../types.ts'

export const listMethods = ({
  credentials,
  hasTotp,
  recoveryCodesLeft,
}: MfaStatus): MfaMethod[] => {
  const methods: MfaMethod[] = []
  if (credentials.length > 0) methods.push('passkey')
  if (hasTotp) methods.push('totp')
  if (methods.length === 0) return ['email']
  if (recoveryCodesLeft > 0) methods.push('recovery')
  return methods
}
