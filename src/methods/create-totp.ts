import { Secret, TOTP } from 'otpauth'
import { TOTP_PERIOD_SECONDS } from '../constants.ts'

export type CreateTotpInput = {
  secret: string
  issuer?: string
  label?: string
}

export const createTotp = ({ secret, issuer, label }: CreateTotpInput): TOTP =>
  new TOTP({
    issuer,
    label,
    digits: 6,
    period: TOTP_PERIOD_SECONDS,
    secret: Secret.fromBase32(secret),
  })
