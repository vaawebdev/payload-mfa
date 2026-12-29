import type { MfaCredential, MfaOptions } from '../types.ts'

export const isUsableHere =
  (options: Pick<MfaOptions, 'serverURL'>) =>
  ({ rpId }: Pick<MfaCredential, 'rpId'>): boolean =>
    rpId === new URL(options.serverURL).hostname
