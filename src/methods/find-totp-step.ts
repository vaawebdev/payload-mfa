import type { Payload } from 'payload'
import { decryptSecret } from '../crypto/decrypt-secret.ts'
import { TOTP_PERIOD_SECONDS } from '../constants.ts'
import { createTotp } from './create-totp.ts'

export type FindTotpStepInput = {
  encryptedSecret: string
  code: string
}

export const findTotpStep = (
  payload: Payload,
  { encryptedSecret, code }: FindTotpStepInput,
): number | null => {
  const now = Date.now()
  const secret = decryptSecret(payload.secret, encryptedSecret)
  const delta = createTotp({ secret }).validate({ token: code, timestamp: now, window: 1 })
  if (delta === null) return null
  return Math.floor(now / 1000 / TOTP_PERIOD_SECONDS) + delta
}
