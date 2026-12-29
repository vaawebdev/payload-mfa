import { randomInt } from 'node:crypto'
import type { PayloadRequest } from 'payload'
import { hashCode } from '../crypto/hash-code.ts'
import {
  MFA_RECOVERY_CODES,
  RECOVERY_CODE_ALPHABET,
  RECOVERY_CODE_COUNT,
  RECOVERY_CODE_LENGTH,
} from '../constants.ts'
import type { UserKey } from '../types.ts'

const generateCode = (): string => {
  const letters = Array.from(
    { length: RECOVERY_CODE_LENGTH },
    () => RECOVERY_CODE_ALPHABET[randomInt(RECOVERY_CODE_ALPHABET.length)],
  ).join('')
  const half = RECOVERY_CODE_LENGTH / 2
  return `${letters.slice(0, half)}-${letters.slice(half)}`
}

export const replaceRecoveryCodes = async (
  req: PayloadRequest,
  userKey: UserKey,
): Promise<string[]> => {
  const { payload } = req
  const codes = Array.from({ length: RECOVERY_CODE_COUNT }, generateCode)
  await payload.db.deleteMany({
    collection: MFA_RECOVERY_CODES,
    where: { userKey: { equals: userKey } },
    req,
  })
  for (const code of codes) {
    const codeHash = hashCode({
      payloadSecret: payload.secret,
      label: 'mfa:recovery-code',
      userKey,
      code,
    })
    await payload.db.create({
      collection: MFA_RECOVERY_CODES,
      data: { userKey, codeHash, used: false },
      req,
    })
  }
  return codes
}
